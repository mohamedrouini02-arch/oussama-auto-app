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

    const dinars = rates && Number(amount) > 0 ? toDzd(Number(amount), currency, rates) : null
    const inUsdt = dinars !== null && rates ? dinars / rates.dzdPerUsdt : null
    const others: [Currency, number][] =
        inUsdt === null || !rates
            ? []
            : ([
                  ['KRW', inUsdt * rates.krwPerUsdt],
                  ['USDT', inUsdt],
              ] as [Currency, number][]).filter(([name]) => name !== currency)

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
                <div className="flex items-end gap-2">
                    <Input className="flex-1" label={text.converter.amount} type="number" min={0} value={amount} onChange={event => setAmount(event.target.value)} />
                    <div className="w-24">
                        <FilterSelect label={text.sales.currency} value={currency} onChange={event => setCurrency(event.target.value as Currency)}>
                            {CURRENCIES.map(name => (
                                <option key={name}>{name}</option>
                            ))}
                        </FilterSelect>
                    </div>
                </div>
                <Input label={text.converter.extra} type="number" min={0} value={extra} onChange={event => setExtra(event.target.value)} />
                <div aria-live="polite">
                    <p className="text-xs text-muted">{text.converter.total}</p>
                    <Money amount={(dinars || 0) + (Number(extra) || 0)} millions className="font-display text-2xl font-semibold" />
                    <p className="mt-1 text-sm text-muted">
                        {others.map(([name, value]) => (
                            <bdi key={name} className="me-4">
                                {format(value)} {name}
                            </bdi>
                        ))}
                    </p>
                    {rates && <bdi className="mt-2 block text-xs text-muted">{text.sales.rates(rates.dzdPerUsdt, rates.krwPerUsdt)}</bdi>}
                    {error && <p className="text-sm text-danger">{error}</p>}
                </div>
            </div>
        </Panel>
    )
}
