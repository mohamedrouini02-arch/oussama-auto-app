import { Database } from '@/lib/database.types'

export type Sale = Database['public']['Tables']['financial_transactions']['Row']
export type SalePayment = Database['public']['Tables']['sale_payments']['Row']
export type Shipment = Database['public']['Tables']['shipment_batches']['Row']

export const SALE_STAGES = ['confirmed', 'reserved', 'bought', 'shipped', 'customs', 'ready', 'delivered'] as const
export type SaleStage = (typeof SALE_STAGES)[number] | 'cancelled'

export const SHIPMENT_STATUSES = ['preparing', 'shipped', 'customs', 'ready', 'delivered'] as const
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number]

type StageFields = Pick<Sale, 'stage' | 'paid_amount'>

/** Older sales have no stage. A deposit is what reserves a car, so it tells which of the first two they are at. */
export const saleStage = (sale: StageFields): SaleStage =>
    (sale.stage as SaleStage | null) || (sale.paid_amount ? 'reserved' : 'confirmed')

export const isOpenSale = (sale: StageFields) => !['delivered', 'cancelled'].includes(saleStage(sale))

export const saleCar = (sale: Pick<Sale, 'car_year' | 'car_brand' | 'car_model'>) =>
    [sale.car_brand, sale.car_model, sale.car_year].filter(Boolean).join(' ')

export function remaining(sale: Pick<Sale, 'amount' | 'paid_amount' | 'stage'>) {
    if (saleStage(sale) === 'cancelled') return 0
    return Math.max(0, (sale.amount || 0) - (sale.paid_amount || 0))
}

/** null when the purchase price is missing: without it there is no profit to show. */
export function saleProfit(
    sale: Pick<Sale, 'amount' | 'car_buying_price' | 'shipping_price' | 'seller_commission' | 'buyer_commission' | 'bureau_commission'>
): number | null {
    if (!sale.car_buying_price) return null
    const costs = [
        sale.car_buying_price,
        sale.shipping_price,
        sale.seller_commission,
        sale.buyer_commission,
        sale.bureau_commission,
    ]
    return sale.amount - costs.reduce<number>((total, cost) => total + (cost || 0), 0)
}

export const MISSING_ITEMS = ['deposit', 'identity', 'nin', 'address', 'vin', 'batch', 'cost'] as const
export type MissingItem = (typeof MISSING_ITEMS)[number]

/** What still has to be filled in before the sale file is complete. */
export function missingItems(sale: Sale): MissingItem[] {
    if (saleStage(sale) === 'cancelled') return []
    const missing: MissingItem[] = []
    if (!sale.paid_amount) missing.push('deposit')
    if (!sale.passport_photo_url && !(sale.id_card_url && sale.id_card_back_url)) missing.push('identity')
    if (!sale.customer_id_card && !sale.passport_number) missing.push('nin')
    if (!sale.customer_address) missing.push('address')
    if (!sale.car_vin) missing.push('vin')
    if (!sale.batch_name) missing.push('batch')
    if (!sale.car_buying_price) missing.push('cost')
    return missing
}

export interface ExchangeRates {
    dzdPerUsdt: number
    krwPerUsdt: number
}

export function toDzd(amount: number, currency: string, rates: ExchangeRates): number | null {
    if (currency === 'DZD') return amount
    if (currency === 'USDT') return rates.dzdPerUsdt ? amount * rates.dzdPerUsdt : null
    if (currency === 'KRW') return rates.krwPerUsdt && rates.dzdPerUsdt ? (amount / rates.krwPerUsdt) * rates.dzdPerUsdt : null
    return null
}

/** Counting rows gives a number already in use once a sale has been deleted. */
export function nextOrderNumber(orderNumbers: (string | null)[]) {
    const used = orderNumbers.filter((value): value is string => /^\d+$/.test(value || '')).map(Number)
    return String(Math.max(100, ...used) + 1)
}
