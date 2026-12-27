'use client'

import { Button, ErrorNote, Input, Money, Panel, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { ExchangeRates, Sale, saleProfit, toDzd } from '@/lib/sales'
import { updateSale } from '@/lib/workflow-api'
import { FormEvent, useState } from 'react'

const COST_FIELDS = ['original_buying_price', 'shipping_price', 'seller_commission', 'buyer_commission', 'bureau_commission'] as const
type CostField = (typeof COST_FIELDS)[number]

interface CostPanelProps {
    sale: Sale
    currentRates: ExchangeRates
    onChanged: () => Promise<unknown>
}

export default function CostPanel({ sale, currentRates, onChanged }: CostPanelProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [currency, setCurrency] = useState(sale.buying_currency || 'KRW')
    const [costs, setCosts] = useState(
        () =>
            Object.fromEntries(
                COST_FIELDS.map(name => [name, sale[name] == null ? '' : String(sale[name])])
            ) as Record<CostField, string>
    )

    // A saved purchase keeps the rates of its day; a new one takes today's.
    const rates =
        sale.car_buying_price && sale.exchange_rate_dzd_usdt
            ? { dzdPerUsdt: sale.exchange_rate_dzd_usdt, krwPerUsdt: sale.exchange_rate_usdt_krw || currentRates.krwPerUsdt }
            : currentRates
    const numbers = Object.fromEntries(
        COST_FIELDS.map(name => [name, costs[name].trim() === '' ? null : Number(costs[name])])
    ) as Record<CostField, number | null>
    const purchase = numbers.original_buying_price ? toDzd(numbers.original_buying_price, currency, rates) : null
    // Older sales may hold only the amount in dinars.
    const purchaseDzd = numbers.original_buying_price ? purchase : sale.original_buying_price ? null : sale.car_buying_price
    const profit = saleProfit({ ...sale, ...numbers, car_buying_price: purchaseDzd })
    const ratesMissing = !!numbers.original_buying_price && purchase === null

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            await updateSale(sale.id, {
                ...numbers,
                buying_currency: currency,
                car_buying_price: purchaseDzd === null ? null : Math.round(purchaseDzd),
                exchange_rate_dzd_usdt: rates.dzdPerUsdt || null,
                exchange_rate_usdt_krw: rates.krwPerUsdt || null,
            })
            await onChanged()
        })
    }

    const costInput = (name: CostField, label: string) => (
        <Input
            label={label}
            type="number"
            step="any"
            min={0}
            value={costs[name]}
            onChange={event => setCosts(current => ({ ...current, [name]: event.target.value }))}
        />
    )

    return (
        <Panel title={text.sales.cost}>
            <form onSubmit={save} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid grid-cols-[1fr_6rem] items-end gap-2">
                        {costInput('original_buying_price', text.sales.purchase)}
                        <Select label={text.sales.currency} value={currency} onChange={event => setCurrency(event.target.value)}>
                            {['KRW', 'USDT', 'DZD'].map(value => (
                                <option key={value}>{value}</option>
                            ))}
                        </Select>
                    </div>
                    {costInput('shipping_price', text.sales.shipping)}
                    {costInput('seller_commission', `${text.sales.seller} (DZD)`)}
                    {costInput('buyer_commission', `${text.sales.buyer} (DZD)`)}
                    {costInput('bureau_commission', `${text.sales.office} (DZD)`)}
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
                    <div>
                        {profit === null ? (
                            <p className="max-w-xs text-sm text-muted">{ratesMissing ? text.sales.noRates : text.sales.profitUnknown}</p>
                        ) : (
                            <>
                                <p className="text-xs text-muted">{text.sales.profit}</p>
                                <Money amount={profit} millions className={`font-display text-2xl font-semibold ${profit < 0 ? 'text-danger' : 'text-ok'}`} />
                                <p className="mt-1 text-xs text-muted">
                                    {text.sales.purchaseDzd}: <Money amount={purchaseDzd || 0} />
                                    {currency !== 'DZD' && <bdi className="block">{text.sales.rates(rates.dzdPerUsdt, rates.krwPerUsdt)}</bdi>}
                                </p>
                            </>
                        )}
                    </div>
                    <Button type="submit" disabled={busy}>
                        {busy ? text.common.saving : text.sales.saveCost}
                    </Button>
                </div>
                <ErrorNote>{error}</ErrorNote>
            </form>
        </Panel>
    )
}
