'use client'

import CarPhoto from '@/components/stock/CarPhoto'
import { Badge, ButtonLink, Empty, LoadState, Money, Page, Panel, SearchBox, Tabs } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { stockStatus, StockStatus } from '@/lib/stock'
import { fetchStock } from '@/lib/workflow-api'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

const STATUSES: StockStatus[] = ['available', 'reserved', 'sold']

export default function StockPage() {
    const { text } = useText()
    const { data: stock, loading, error, reload } = useAsyncData(fetchStock)
    const [status, setStatus] = useState<StockStatus>('available')
    const [search, setSearch] = useState('')

    const words = search.toLowerCase().trim()
    const visible = (stock || []).filter(car =>
        words
            ? [car.brand, car.model, car.year, car.color, car.vin, car.location].join(' ').toLowerCase().includes(words)
            : stockStatus(car) === status
    )

    return (
        <Page
            title={text.stock.title}
            actions={
                <ButtonLink href="/inventory/new" look="primary">
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.stock.new}
                </ButtonLink>
            }
        >
            {!stock ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                        <Tabs
                            label={text.stock.title}
                            value={status}
                            onChange={setStatus}
                            options={STATUSES.map(value => ({
                                value,
                                label: text.stock[value],
                                count: stock.filter(car => stockStatus(car) === value).length,
                            }))}
                        />
                        <SearchBox value={search} onChange={setSearch} />
                    </div>
                    {visible.length === 0 ? (
                        <Panel flush>
                            <Empty>{text.stock.empty}</Empty>
                        </Panel>
                    ) : (
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-4">
                            {visible.map(car => (
                                <li key={car.id}>
                                    <Link
                                        href={`/inventory/details?id=${car.id}`}
                                        className="block h-full overflow-hidden rounded-lg bg-surface transition duration-200 ease-glide hover:-translate-y-1 hover:shadow-lift"
                                    >
                                        <span className="relative block">
                                            <CarPhoto car={car} className="aspect-[4/5] w-full" />
                                            {(words || status !== 'available') && (
                                                <span className="absolute start-2 top-2">
                                                    <Badge tone={stockStatus(car) === 'available' ? 'ok' : 'neutral'}>{text.stock[stockStatus(car)]}</Badge>
                                                </span>
                                            )}
                                        </span>
                                        <span className="block p-4">
                                            <bdi className="block truncate font-semibold">
                                                {car.brand} {car.model}
                                            </bdi>
                                            <bdi className="block truncate text-xs text-muted">
                                                {[car.year, car.mileage && `${car.mileage.toLocaleString('en-US')} km`, car.color].filter(Boolean).join(', ')}
                                            </bdi>
                                            <Money amount={car.selling_price || 0} className="wide mt-2 block text-base sm:text-lg" />
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </Page>
    )
}
