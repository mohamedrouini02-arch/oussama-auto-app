'use client'

import { Badge, ButtonLink, Empty, FilterSelect, LoadState, Money, Page, Panel, SearchBox, Tabs } from '@/components/ui'
import { RouteMark } from '@/components/ui/RouteLine'
import { CarThumb } from '@/components/ui/CarCut'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { isOpenSale, missingItems, remaining, Sale, saleCar, saleStage } from '@/lib/sales'
import { fetchSales, fetchShipments } from '@/lib/workflow-api'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

const FILTERS = {
    open: isOpenSale,
    unpaid: (sale: Sale) => remaining(sale) > 0,
    incomplete: (sale: Sale) => missingItems(sale).length > 0,
    delivered: (sale: Sale) => saleStage(sale) === 'delivered',
    all: () => true,
}
type Filter = keyof typeof FILTERS
const NO_SHIPMENT = '-'

const matchesSearch = (sale: Sale, search: string) =>
    [sale.customer_name, sale.customer_phone, saleCar(sale), sale.car_vin, sale.order_number, sale.batch_name]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim())

export default function SalesPage() {
    const { text } = useText()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sales, shipments] = await Promise.all([fetchSales(), fetchShipments()])
        return { sales, shipments }
    })
    const [filter, setFilter] = useState<Filter>(() => {
        const requested = new URLSearchParams(window.location.search).get('show')
        return requested && requested in FILTERS ? (requested as Filter) : 'open'
    })
    const [search, setSearch] = useState('')
    const [shipment, setShipment] = useState('')

    const labels: Record<Filter, string> = {
        open: text.sales.open,
        unpaid: text.sales.unpaid,
        incomplete: text.sales.incomplete,
        delivered: text.stage.delivered,
        all: text.common.all,
    }
    const inShipment = (data?.sales || []).filter(
        sale => !shipment || (shipment === NO_SHIPMENT ? !sale.batch_name : sale.batch_name === shipment)
    )
    const visible = inShipment.filter(sale => (search.trim() ? matchesSearch(sale, search) : FILTERS[filter](sale)))
    const totalLeft = visible.reduce((sum, sale) => sum + remaining(sale), 0)

    return (
        <Page
            title={text.sales.title}
            actions={
                <ButtonLink href="/sales/new" look="primary">
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.sales.new}
                </ButtonLink>
            }
        >
            {!data ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.sales.title}
                        value={filter}
                        onChange={setFilter}
                        options={(Object.keys(FILTERS) as Filter[]).map(value => ({
                            value,
                            label: labels[value],
                            count: inShipment.filter(FILTERS[value]).length,
                        }))}
                    />
                    <div className="flex flex-wrap gap-2">
                        <SearchBox value={search} onChange={setSearch} />
                        <FilterSelect label={text.sales.allShipments} value={shipment} onChange={event => setShipment(event.target.value)}>
                            <option value="">{text.sales.allShipments}</option>
                            {data.shipments.map(row => (
                                <option key={row.id} value={row.name}>
                                    {row.name}
                                </option>
                            ))}
                            <option value={NO_SHIPMENT}>{text.sales.noShipment}</option>
                        </FilterSelect>
                    </div>
                    <Panel
                        flush
                        title={text.common.cars(visible.length)}
                        aside={
                            totalLeft > 0 && (
                                <span className="text-sm">
                                    {text.sales.left}: <Money amount={totalLeft} className="font-semibold" />
                                </span>
                            )
                        }
                    >
                        {visible.length === 0 ? (
                            <Empty>{text.sales.empty}</Empty>
                        ) : (
                            <ul className="divide-y divide-line">
                                {visible.map(sale => {
                                    const missing = missingItems(sale)
                                    const left = remaining(sale)
                                    return (
                                        <li key={sale.id}>
                                            <Link
                                                href={`/sales/details?id=${sale.id}`}
                                                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3 transition-colors hover:bg-raised md:grid-cols-[1.7fr_1fr_1fr_auto] sm:px-6"
                                            >
                                                <span className="flex min-w-0 items-center gap-3">
                                                    <CarThumb model={sale.car_model} className="max-sm:w-13" />
                                                    <span className="min-w-0">
                                                        <bdi className="line-clamp-2 font-semibold sm:line-clamp-1">{saleCar(sale)}</bdi>
                                                        <span className="flex gap-2 text-xs text-muted">
                                                            {sale.order_number && <bdi>#{sale.order_number}</bdi>}
                                                            <bdi className="truncate">{sale.customer_name}</bdi>
                                                        </span>
                                                    </span>
                                                </span>
                                                <span className="order-3 md:order-none">
                                                    <RouteMark stage={saleStage(sale)} />
                                                </span>
                                                <span className="order-4 flex flex-wrap justify-end gap-1 md:order-none md:justify-start">
                                                    {sale.batch_name && <Badge>{sale.batch_name}</Badge>}
                                                    {missing.length > 0 && (
                                                        <Badge tone="warn">
                                                            {missing.length === 1 ? text.sales.missing[missing[0]] : `${text.sales.missingFile}: ${missing.length}`}
                                                        </Badge>
                                                    )}
                                                </span>
                                                <span className="text-end">
                                                    <Money amount={sale.amount} className="block text-sm font-medium" />
                                                    <span className={left > 0 ? 'text-xs font-medium text-brand-text' : 'text-xs text-ok'}>
                                                        {left > 0 ? (
                                                            <>
                                                                {text.sales.left}: <Money amount={left} />
                                                            </>
                                                        ) : (
                                                            text.sales.fullyPaid
                                                        )}
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                    </Panel>
                </div>
            )}
        </Page>
    )
}
