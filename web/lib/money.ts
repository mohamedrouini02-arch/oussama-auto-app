import { remaining, Sale, saleProfit, saleStage } from '@/lib/sales'

/** "2026-12" in local time, so the last day of a month stays in its month. */
export function monthKey(date: string) {
    // A date without a time is the same day everywhere.
    if (date.length === 10) return date.slice(0, 7)
    const local = new Date(date)
    return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}`
}

export interface MoneySummary {
    cars: number
    sold: number
    collected: number
    toCollect: number
    profit: number
    carsWithCost: number
}

export function summarize(sales: Sale[]): MoneySummary {
    const kept = sales.filter(sale => saleStage(sale) !== 'cancelled')
    const profits = kept.map(saleProfit).filter((profit): profit is number => profit !== null)
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
    return {
        cars: kept.length,
        sold: sum(kept.map(sale => sale.amount)),
        collected: sum(kept.map(sale => sale.paid_amount || 0)),
        toCollect: sum(kept.map(remaining)),
        profit: sum(profits),
        carsWithCost: profits.length,
    }
}
