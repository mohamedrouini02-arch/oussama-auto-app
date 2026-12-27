import { Lead, StockCar } from '@/lib/leads'
import { Sale } from '@/lib/sales'
import { format } from 'date-fns'

/** Everything printed on an order form or contract. Unknown details stay empty: never print a guess. */
export function paperData(sale: Sale, lead: Lead | null, car: StockCar | null) {
    const mileage = sale.car_milage || car?.mileage
    return {
        orderNumber: sale.order_number || sale.related_order_number || '',
        date: format(sale.transaction_date ? new Date(sale.transaction_date) : new Date(), 'dd/MM/yyyy'),
        name: sale.customer_name || lead?.customer_name || '',
        phone: sale.customer_phone || lead?.customer_phone || '',
        address: sale.customer_address || lead?.customer_wilaya || '',
        id: sale.customer_id_card || sale.passport_number || '',
        postalCode: sale.customer_postal_code || '',
        email: sale.customer_email || '',
        brand: (sale.car_brand || car?.brand || '').toUpperCase(),
        model: (sale.car_model || car?.model || '').toUpperCase(),
        trim: (sale.car_trim || car?.trim || '').toUpperCase(),
        color: (sale.car_color || car?.color || '').toUpperCase(),
        energy: (sale.car_energy || car?.energy || '').toUpperCase(),
        transmission: (sale.car_transmission || car?.transmission || '').toUpperCase(),
        year: String(sale.car_year || car?.year || ''),
        mileage: mileage ? `${mileage.toLocaleString('en-US')} KM` : '',
        vin: (sale.car_vin || car?.vin || car?.vin_number || '').toUpperCase(),
        origin: (sale.country_of_origin || car?.country_of_origin || '').toUpperCase(),
        total: sale.amount || 0,
        paid: sale.paid_amount || 0,
        paymentMethod: sale.payment_method || '',
        delivery: sale.delivery_method || 'RORO',
    }
}

export type PaperData = ReturnType<typeof paperData>

/** The important details that are missing, by the names used in the texts. */
export function paperBlanks(data: PaperData, kind: 'order' | 'contract') {
    const details = {
        name: data.name,
        phone: data.phone,
        address: data.address,
        id: data.id,
        ...(kind === 'order' && { car: data.brand && data.model, vin: data.vin, price: data.total }),
    }
    return Object.entries(details)
        .filter(([, value]) => !value)
        .map(([name]) => name)
}
