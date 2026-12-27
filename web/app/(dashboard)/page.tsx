'use client'

import CurrencyConverter from '@/components/CurrencyConverter'
import { Badge, ButtonLink, Empty, LoadState, Money, Page, Panel } from '@/components/ui'
import { RouteMark } from '@/components/ui/RouteLine'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { daysSince, dueLeads, Lead, leadBudget, leadCar } from '@/lib/leads'
import { isOpenSale, missingItems, remaining, Sale, saleCar, saleStage, Shipment, ShipmentStatus } from '@/lib/sales'
import { fetchLeads, fetchSales, fetchShipments, fetchUnreadMessageCount } from '@/lib/workflow-api'
import { Phone, Plus } from 'lucide-react'
import Link from 'next/link'
import { ReactNode } from 'react'

const ROWS = 5

export default function TodayPage() {
    const { text, formatDate } = useText()
    const { isAdmin } = usePermissions()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [leads, sales, shipments, unread] = await Promise.all([
            fetchLeads(),
            isAdmin ? fetchSales() : ([] as Sale[]),
            isAdmin ? fetchShipments() : ([] as Shipment[]),
            fetchUnreadMessageCount(),
        ])
        return { leads, sales, shipments, unread }
    }, [isAdmin])

    const title = <span suppressHydrationWarning>{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</span>
    if (!data) {
        return (
            <Page title={title}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const due = dueLeads(data.leads)
    const unpaid = data.sales.filter(sale => remaining(sale) > 0).sort((a, b) => remaining(b) - remaining(a))
    const toCollect = unpaid.reduce((sum, sale) => sum + remaining(sale), 0)
    const incomplete = data.sales.filter(sale => isOpenSale(sale) && missingItems(sale).length > 0)
    const shipments = data.shipments.filter(shipment => !shipment.is_archived && shipment.status !== 'delivered')
    const onTheWay = data.sales.filter(sale => ['shipped', 'customs'].includes(saleStage(sale)))

    return (
        <Page
            title={title}
            actions={
                <>
                    <ButtonLink href="/orders/new">
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.today.newLead}
                    </ButtonLink>
                    {isAdmin && (
                        <ButtonLink href="/sales/new">
                            <Plus className="h-4 w-4" aria-hidden />
                            {text.today.newSale}
                        </ButtonLink>
                    )}
                    <ButtonLink href="/inventory/new">
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.today.newCar}
                    </ButtonLink>
                </>
            }
        >
            <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line lg:grid-cols-4">
                    <Figure label={text.today.leadsDue} href="/orders">
                        {due.length}
                    </Figure>
                    {isAdmin && (
                        <>
                            <Figure label={text.today.moneyDue} href="/sales?show=unpaid">
                                <Money amount={toCollect} />
                            </Figure>
                            <Figure label={text.today.carsMoving} href="/shipments">
                                {onTheWay.length}
                            </Figure>
                        </>
                    )}
                    <Figure label={text.today.unread} href="/messages">
                        {data.unread}
                    </Figure>
                </dl>

                <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                    <div className="space-y-4">
                        <Panel
                            title={text.today.callList}
                            aside={
                                due.length > 0 && (
                                    <ButtonLink small look="primary" href="/orders/call">
                                        <Phone className="h-4 w-4" aria-hidden />
                                        {text.today.startCalling}
                                    </ButtonLink>
                                )
                            }
                            flush
                        >
                            <Rows items={due} empty={text.today.noLeadsDue} moreHref="/orders" render={lead => <LeadRow key={lead.id} lead={lead} />} />
                        </Panel>
                        {isAdmin && (
                            <>
                                <Panel title={text.today.moneyTitle} flush>
                                    <Rows
                                        items={unpaid}
                                        empty={text.today.noMoney}
                                        moreHref="/sales?show=unpaid"
                                        render={sale => (
                                            <SaleRow key={sale.id} sale={sale}>
                                                <Money amount={remaining(sale)} className="font-display font-semibold" />
                                            </SaleRow>
                                        )}
                                    />
                                </Panel>
                                <Panel title={text.today.incomplete} aside={incomplete.length > 0 && <Badge tone="warn">{incomplete.length}</Badge>} flush>
                                    <Rows
                                        items={incomplete}
                                        empty={text.today.noIncomplete}
                                        moreHref="/sales?show=incomplete"
                                        render={sale => (
                                            <SaleRow key={sale.id} sale={sale}>
                                                <span className="max-w-44 text-end text-xs text-warn">
                                                    {missingItems(sale)
                                                        .map(item => text.sales.missing[item])
                                                        .join(', ')}
                                                </span>
                                            </SaleRow>
                                        )}
                                    />
                                </Panel>
                            </>
                        )}
                    </div>
                    <div className="space-y-4">
                        {isAdmin && (
                            <Panel title={text.today.shipments} flush>
                                <Rows
                                    items={shipments}
                                    empty={text.today.noShipments}
                                    moreHref="/shipments"
                                    render={shipment => (
                                        <ShipmentRow key={shipment.id} shipment={shipment} cars={data.sales.filter(sale => sale.batch_name === shipment.name).length} />
                                    )}
                                />
                            </Panel>
                        )}
                        <CurrencyConverter />
                    </div>
                </div>
            </div>
        </Page>
    )
}

const Figure = ({ label, href, children }: { label: string; href: string; children: ReactNode }) => (
    <Link href={href} className="flex flex-col bg-surface px-4 py-4 hover:bg-raised sm:px-5">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="mt-1 font-display text-lg font-semibold tabular-nums sm:text-2xl">{children}</dd>
    </Link>
)

interface RowsProps<T> {
    items: T[]
    empty: string
    moreHref: string
    render: (item: T) => ReactNode
}

function Rows<T>({ items, empty, moreHref, render }: RowsProps<T>) {
    const { text } = useText()
    if (items.length === 0) return <Empty>{empty}</Empty>
    return (
        <>
            <ul className="divide-y divide-line">{items.slice(0, ROWS).map(render)}</ul>
            {items.length > ROWS && (
                <Link href={moreHref} className="block border-t border-line px-4 py-3 text-center text-sm text-muted hover:bg-raised hover:text-ink">
                    {text.common.showMore} ({items.length - ROWS})
                </Link>
            )}
        </>
    )
}

const ROW = 'flex min-h-14 items-center justify-between gap-4 px-4 py-2.5 hover:bg-raised sm:px-5'

function LeadRow({ lead }: { lead: Lead }) {
    const { text } = useText()
    return (
        <li>
            <Link href={`/orders/details?id=${lead.id}`} className={ROW}>
                <span className="min-w-0">
                    <span dir="auto" className="block truncate text-sm font-medium">
                        {lead.customer_name}
                    </span>
                    <bdi className="block truncate text-xs text-muted">{[leadCar(lead), leadBudget(lead)].filter(Boolean).join(', ')}</bdi>
                </span>
                <span className="shrink-0 text-xs text-muted">{text.common.daysAgo(daysSince(lead.created_at))}</span>
            </Link>
        </li>
    )
}

const SaleRow = ({ sale, children }: { sale: Sale; children: ReactNode }) => (
    <li>
        <Link href={`/sales/details?id=${sale.id}`} className={ROW}>
            <span className="min-w-0">
                <bdi className="block truncate text-sm font-medium">{saleCar(sale)}</bdi>
                <bdi className="block truncate text-xs text-muted">{sale.customer_name}</bdi>
            </span>
            {children}
        </Link>
    </li>
)

function ShipmentRow({ shipment, cars }: { shipment: Shipment; cars: number }) {
    const { text, formatDate } = useText()
    const isLate = !!shipment.eta && shipment.status === 'shipped' && new Date(shipment.eta) < new Date(new Date().toDateString())
    return (
        <li>
            <Link href="/shipments" className={ROW}>
                <span className="min-w-0">
                    <bdi className="block truncate text-sm font-medium">{shipment.name}</bdi>
                    <span className="block text-xs text-muted">
                        {text.common.cars(cars)}
                        {shipment.eta && `, ${formatDate(shipment.eta, { day: 'numeric', month: 'short' })}`}
                    </span>
                    {shipment.status === 'preparing' && shipment.files_deadline && (
                        <span className="block text-xs text-warn">
                            {text.shipments.deadline}: {formatDate(shipment.files_deadline, { day: 'numeric', month: 'short' })}
                        </span>
                    )}
                    {isLate && <span className="block text-xs text-warn">{text.today.late}</span>}
                </span>
                <RouteMark stage={shipment.status as ShipmentStatus} />
            </Link>
        </li>
    )
}
