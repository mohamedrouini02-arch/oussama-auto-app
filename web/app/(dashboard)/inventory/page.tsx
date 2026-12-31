'use client'

import AssignCarDialog from '@/components/stock/AssignCarDialog'
import CarPhoto from '@/components/stock/CarPhoto'
import ShareCarDialog from '@/components/stock/ShareCarDialog'
import { Badge, Button, buttonClass, ButtonLink, Empty, LoadState, Money, Page, Panel, SearchBox, Tabs } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { StockCar } from '@/lib/leads'
import { carBuyer, stockCarName, stockStatus, StockStatus } from '@/lib/stock'
import { fetchStock } from '@/lib/workflow-api'
import { clsx } from 'clsx'
import { MessageCircle, Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

const STATUSES: StockStatus[] = ['available', 'reserved', 'sold']

export default function StockPage() {
    const { text, formatKm } = useText()
    const { data: stock, loading, error, reload } = useAsyncData(fetchStock)
    const [status, setStatus] = useKept<StockStatus>('stock.status', 'available')
    const [search, setSearch] = useKept('stock.search', '')
    const { canEdit } = usePermissions()
    const [dialog, setDialog] = useState<{ car: StockCar; action: 'share' | 'reserved' | 'sold' } | null>(null)
    const closeDialog = () => setDialog(null)

    const words = search.toLowerCase().trim()
    const visible = (stock || []).filter(car =>
        words
            ? [car.brand, car.model, car.year, car.color, car.vin, car.location, carBuyer(car)?.name, carBuyer(car)?.phone].join(' ').toLowerCase().includes(words)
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
                                <li
                                    key={car.id}
                                    className="on-surface relative flex flex-col overflow-hidden rounded-lg bg-surface transition duration-200 ease-glide hover:-translate-y-1 hover:shadow-lift"
                                >
                                    <Link href={`/inventory/details?id=${car.id}`} className="block flex-1">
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
                                                {[car.year, car.mileage && formatKm(car.mileage), car.color].filter(Boolean).join(', ')}
                                            </bdi>
                                            <Money amount={car.selling_price || 0} className="wide mt-2 block text-base sm:text-lg" />
                                            {carBuyer(car) && (
                                                <bdi className="mt-1 block truncate text-sm">{carBuyer(car)?.name || carBuyer(car)?.phone}</bdi>
                                            )}
                                        </span>
                                    </Link>
                                    {stockStatus(car) === 'available' && (
                                        <>
                                            <button
                                                type="button"
                                                aria-label={`${text.stock.share}: ${stockCarName(car)}`}
                                                onClick={() => setDialog({ car, action: 'share' })}
                                                className={clsx(buttonClass('whatsapp'), 'absolute end-2 top-2 w-12 px-0!')}
                                            >
                                                <MessageCircle className="h-5 w-5" aria-hidden />
                                            </button>
                                            {canEdit(car) && (
                                                <div className="flex gap-2 px-3 pb-3 sm:px-4 sm:pb-4">
                                                    <Button small className="flex-1 px-2!" onClick={() => setDialog({ car, action: 'reserved' })}>
                                                        {text.stock.reserve}
                                                    </Button>
                                                    <Button small look="ink" className="flex-1 px-2!" onClick={() => setDialog({ car, action: 'sold' })}>
                                                        {text.stock.sold}
                                                    </Button>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
            {dialog?.action === 'share' && <ShareCarDialog car={dialog.car} onClose={closeDialog} />}
            {(dialog?.action === 'reserved' || dialog?.action === 'sold') && (
                <AssignCarDialog car={dialog.car} status={dialog.action} onClose={closeDialog} onSaved={reload} />
            )}
        </Page>
    )
}
