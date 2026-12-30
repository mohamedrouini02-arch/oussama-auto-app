import { StockCar } from '@/lib/leads'

export type StockStatus = 'available' | 'reserved' | 'sold'

export function stockStatus(car: Pick<StockCar, 'status'>): StockStatus {
    const status = car.status?.toLowerCase()
    return status === 'sold' || status === 'reserved' ? status : 'available'
}

/** A client who is not in the leads list. */
export interface Buyer {
    name: string
    phone: string
}

const BUYER_SEPARATOR = ' · '

/** Name and phone share the car's one text column for its buyer. */
export function buyerText({ name, phone }: Buyer) {
    if (phone.trim()) return `${name.trim()}${BUYER_SEPARATOR}${phone.trim()}`
    return name.trim() || null
}

/** An available car can still carry the buyer of a cancelled sale, which no longer counts. */
export function carBuyer(car: Pick<StockCar, 'status' | 'assigned_to_buyer'>): Buyer | null {
    if (!car.assigned_to_buyer || stockStatus(car) === 'available') return null
    const end = car.assigned_to_buyer.lastIndexOf(BUYER_SEPARATOR)
    if (end === -1) return { name: car.assigned_to_buyer, phone: '' }
    return { name: car.assigned_to_buyer.slice(0, end), phone: car.assigned_to_buyer.slice(end + BUYER_SEPARATOR.length) }
}

export const stockCarName = (car: Pick<StockCar, 'brand' | 'model' | 'year'>) => `${car.brand} ${car.model} ${car.year}`

/** A car must clear Algerian customs before its third birthday. */
export function thirdBirthday(firstRegistration: string) {
    const date = new Date(firstRegistration)
    date.setFullYear(date.getFullYear() + 3)
    return date
}

export type StockCheck = 'price' | 'mileage' | 'year'

/** Values that are almost always a typing mistake. They can still be saved after a second look. */
export function unusualValues(car: { selling_price: number | null; mileage: number | null; year: number }): StockCheck[] {
    const checks: StockCheck[] = []
    if (car.selling_price !== null && (car.selling_price < 1_000_000 || car.selling_price > 20_000_000)) checks.push('price')
    if (car.mileage !== null && car.mileage > 300_000) checks.push('mileage')
    if (car.year < 2005 || car.year > new Date().getFullYear() + 1) checks.push('year')
    return checks
}
