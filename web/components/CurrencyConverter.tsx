'use client'

import { FilterSelect, Input, Money, Panel } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { toDzd } from '@/lib/sales'
import { fetchExchangeRates } from '@/lib/workflow-api'
import Link from 'next/link'
import { useState } from 'react'

const CURRENCIES = ['KRW', 'USDT', 'DZD'] as const
type Currency = (typeof CURRENCIES)[number]

const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: value < 1000 ? 2 : 0 })

export default function CurrencyConverter() {
    const { text } = useText()
    const { data: rates, error } = useAsyncData(fetchExchangeRates)
    const [amount, setAmount] = useState('')
    const [currency, setCurrency] = useState<Currency>('KRW')
    const [extra, setExtra] = useState('')
    const [extraCurrency, setExtraCurrency] = useState<Currency>('DZD')

    // null when a rate that is needed has not been set.
    const inDinars = (value: string, from: Currency) => (Number(value) && rates ? toDzd(Number(value), from, rates) : 0)
    const price = inDinars(amount, currency)
    const costs = inDinars(extra, extraCurrency)
    const total = price === null || costs === null ? null : price + costs
    const totalInUsdt = total && rates?.dzdPerUsdt ? total / rates.dzdPerUsdt : 0

    return (
        <Panel
            title={text.converter.title}
            aside={
                <Link href="/settings" className="text-sm text-muted underline hover:text-ink">
                    {text.converter.changeRates}
                </Link>
            }
        >
            <div className="space-y-4">
                <AmountInput label={text.converter.amount} value={amount} onChange={setAmount} currency={currency} onCurrencyChange={setCurrency} />
                <AmountInput label={text.converter.extra} value={extra} onChange={setExtra} currency={extraCurrency} onCurrencyChange={setExtraCurrency} />
                <div aria-live="polite">
                    <p className="text-xs text-muted">{text.converter.total}</p>
                    {total === null ? (
                        <p className="text-sm text-danger">{text.sales.noRates}</p>
                    ) : (
                        <Money amount={total} millions className="wide text-3xl" />
                    )}
                    {rates && totalInUsdt > 0 && (
                        <p className="mt-1 flex flex-wrap gap-x-4 text-sm font-medium">
                            {rates.krwPerUsdt > 0 && <bdi>{format(totalInUsdt * rates.krwPerUsdt)} KRW</bdi>}
                            <bdi>{format(totalInUsdt)} USDT</bdi>
                        </p>
                    )}
                    {rates && <bdi className="mt-2 block text-xs text-muted">{text.sales.rates(rates.dzdPerUsdt, rates.krwPerUsdt)}</bdi>}
                    {error && <p className="text-sm text-danger">{error}</p>}
                </div>
            </div>
        </Panel>
    )
}

interface AmountInputProps {
    label: string
    value: string
    onChange: (value: string) => void
    currency: Currency
    onCurrencyChange: (currency: Currency) => void
}

function AmountInput({ label, value, onChange, currency, onCurrencyChange }: AmountInputProps) {
    const { text } = useText()
    return (
        <div className="flex items-end gap-2">
            <Input className="min-w-0 flex-1" label={label} type="number" min={0} step="any" value={value} onChange={event => onChange(event.target.value)} />
            <div className="w-24">
                <FilterSelect
                    label={`${text.sales.currency}: ${label}`}
                    value={currency}
                    onChange={event => onCurrencyChange(event.target.value as Currency)}
                >
                    {CURRENCIES.map(name => (
                        <option key={name}>{name}</option>
                    ))}
                </FilterSelect>
            </div>
        </div>
    )
}
