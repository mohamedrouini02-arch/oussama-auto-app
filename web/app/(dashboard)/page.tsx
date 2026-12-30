'use client'

import CurrencyConverter from '@/components/CurrencyConverter'
import { ButtonLink, formatNumber, LoadState, Money, Page } from '@/components/ui'
import { CarThumb, GroundShadow } from '@/components/ui/CarCut'
import { SeaMap, voyageProgress } from '@/components/ui/SeaMap'
import { Stage, StageColor } from '@/components/ui/Stage'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { daysSince, dueLeads, Lead, leadBudget, leadCar } from '@/lib/leads'
import { carCut } from '@/lib/car-cut'
import { isOpenSale, missingItems, remaining, Sale, saleCar, saleStage, Shipment } from '@/lib/sales'
import { fetchLeads, fetchSales, fetchShipments, fetchUnreadMessageCount } from '@/lib/workflow-api'
import { ArrowUpRight, Phone, Plus } from 'lucide-react'
import Link from 'next/link'
import { ReactNode } from 'react'

const ROWS = 4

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
            <div className="grid gap-3 lg:grid-cols-12">
                <Stage color="brand" className={isAdmin ? 'lg:col-span-5' : 'lg:col-span-7'}>
                    <LeadsArea due={due} />
                </Stage>
                {isAdmin && (
                    <>
                        <Stage color="sea" order={1} className="lg:col-span-7">
                            <SeaArea shipments={shipments} sales={data.sales} moving={onTheWay.length} />
                        </Stage>
                        <Subject color="sun" order={2} label={text.today.moneyDue} href="/sales?show=unpaid" figure={formatNumber(toCollect)} unit="DA">
                            <Rows
                                items={unpaid}
                                empty={text.today.noMoney}
                                render={sale => (
                                    <SaleRow key={sale.id} sale={sale}>
                                        <Money amount={remaining(sale)} className="text-sm font-semibold" />
                                    </SaleRow>
                                )}
                            />
                        </Subject>
                        <Subject color="ice" order={3} label={text.today.incomplete} href="/sales?show=incomplete" figure={incomplete.length}>
                            <Rows
                                items={incomplete}
                                empty={text.today.noIncomplete}
                                render={sale => (
                                    <SaleRow key={sale.id} sale={sale}>
                                        <>
                                            <span className="wide text-xl sm:hidden">{missingItems(sale).length}</span>
                                            <span className="hidden max-w-44 truncate text-end text-xs sm:block">
                                                {missingItems(sale)
                                                    .map(item => text.sales.missing[item])
                                                    .join(', ')}
                                            </span>
                                        </>
                                    </SaleRow>
                                )}
                            />
                        </Subject>
                    </>
                )}
                <div className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-5'}>
                    <CurrencyConverter />
                </div>
                <Link href="/messages" className="group flex flex-col justify-between gap-4 rounded-lg bg-surface p-5 sm:p-6 lg:col-span-5">
                    <span className="flex items-start justify-between gap-4">
                        <span className="text-lg font-semibold">{text.today.unread}</span>
                        <Arrow />
                    </span>
                    <span className="wide text-7xl leading-[0.9] lg:text-[11rem]">{data.unread}</span>
                </Link>
            </div>
        </Page>
    )
}

const Arrow = () => (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night text-white transition-transform duration-200 ease-glide group-hover:scale-110">
        <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
    </span>
)

function LeadsArea({ due }: { due: Lead[] }) {
    const { text } = useText()
    // The car most of these clients ask for stands in the picture.
    const wanted = new Map<string, number>()
    for (const lead of due) {
        const cut = carCut(leadCar(lead))
        if (cut) wanted.set(cut, (wanted.get(cut) || 0) + 1)
    }
    const picture = [...wanted].sort((a, b) => b[1] - a[1])[0]?.[0]

    return (
        <div className="flex h-full flex-col p-5 sm:p-6">
            <Link href="/orders" className="text-lg font-semibold">
                {text.today.leadsDue}
            </Link>
            <div className="relative mt-1 mb-4 min-h-44 flex-1 sm:min-h-56">
                <p className="wide text-[8.5rem] leading-[0.9] sm:text-[11rem]">{due.length}</p>
                {picture && (
                    <div className="absolute -end-8 bottom-0 w-[68%] animate-drive sm:w-[74%]">
                        <GroundShadow />
                        <img src={picture} alt="" className="relative w-full" />
                    </div>
                )}
            </div>
            {due.length === 0 ? (
                <p className="text-sm">{text.today.noLeadsDue}</p>
            ) : (
                <>
                    <ul className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2">
                        {due.slice(0, 4).map(lead => (
                            <li key={lead.id} className="min-w-0">
                                <Link href={`/orders/details?id=${lead.id}`} className="block hover:underline">
                                    <span dir="auto" className="block truncate text-sm font-semibold">
                                        {lead.customer_name}
                                    </span>
                                    <bdi className="block truncate text-xs">
                                        {keepNumbers([leadCar(lead), leadBudget(lead)].filter(Boolean).join(', ')) || text.common.daysAgo(daysSince(lead.created_at))}
                                    </bdi>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <ButtonLink look="ink" href="/orders/call" className="self-start">
                        <Phone className="h-4 w-4" aria-hidden />
                        {text.today.startCalling}
                    </ButtonLink>
                </>
            )}
        </div>
    )
}

interface SeaAreaProps {
    shipments: Shipment[]
    sales: Sale[]
    moving: number
}

function SeaArea({ shipments, sales, moving }: SeaAreaProps) {
    const { text } = useText()
    const voyages = shipments.flatMap(shipment => {
        const progress = voyageProgress(shipment)
        return progress === null ? [] : [{ name: shipment.name, progress }]
    })
    return (
        <div className="flex h-full flex-col">
            <div className="relative z-10 flex items-start justify-between p-5 pb-0 sm:p-6 sm:pb-0">
                <Link href="/shipments" className="text-lg font-semibold">
                    {text.today.carsMoving}
                </Link>
                <p className="wide text-7xl leading-[0.9]">{moving}</p>
            </div>
            <SeaMap voyages={voyages} className="mt-3 w-full flex-1 sm:-mt-12" />
            {shipments.length === 0 ? (
                <p className="p-6 text-sm">{text.today.noShipments}</p>
            ) : (
                <ul className="grid gap-2 p-3 sm:grid-cols-3">
                    {shipments.slice(0, 3).map(shipment => (
                        <ShipmentItem key={shipment.id} shipment={shipment} cars={sales.filter(sale => sale.batch_name === shipment.name).length} />
                    ))}
                </ul>
            )}
        </div>
    )
}

function ShipmentItem({ shipment, cars }: { shipment: Shipment; cars: number }) {
    const { text, formatDate } = useText()
    const day = (value: string) => formatDate(value, { day: 'numeric', month: 'short' })
    const isLate = !!shipment.eta && shipment.status === 'shipped' && new Date(shipment.eta) < new Date(new Date().toDateString())
    return (
        <li>
            <Link href="/shipments" className="block h-full rounded-md bg-white/10 px-4 py-3 transition-colors hover:bg-white/20">
                <span className="flex items-baseline justify-between gap-2">
                    <bdi className="truncate text-sm font-semibold">{shipment.name}</bdi>
                    <span className="text-xs whitespace-nowrap">{text.stage[shipment.status as 'preparing']}</span>
                </span>
                <span className="block text-xs text-white/75">
                    {text.common.cars(cars)}
                    {shipment.eta && `, ${day(shipment.eta)}`}
                </span>
                {shipment.status === 'preparing' && shipment.files_deadline && (
                    <span className="block text-xs text-sun">
                        {text.shipments.deadline}: {day(shipment.files_deadline)}
                    </span>
                )}
                {isLate && <span className="block text-xs text-sun">{text.today.late}</span>}
            </Link>
        </li>
    )
}

interface SubjectProps {
    color: StageColor
    order: number
    label: string
    href: string
    figure: ReactNode
    unit?: string
    children: ReactNode
}

const Subject = ({ color, order, label, href, figure, unit, children }: SubjectProps) => (
    <Stage color={color} order={order} className="flex flex-col lg:col-span-6">
        <Link href={href} className="group relative block p-5 pb-4 sm:p-6 sm:pb-4">
            <span>
                <span className="block text-lg font-semibold">{label}</span>
                <span className="wide mt-6 block text-[2.3rem] sm:mt-3 leading-none sm:text-5xl">
                    <bdi>
                        {figure}
                        {unit && <span className="ms-2 text-xl">{unit}</span>}
                    </bdi>
                </span>
            </span>
            <span className="absolute end-5 top-5">
                <Arrow />
            </span>
        </Link>
        {children}
    </Stage>
)

interface RowsProps<T> {
    items: T[]
    empty: string
    render: (item: T) => ReactNode
}

const Rows = <T,>({ items, empty, render }: RowsProps<T>) =>
    items.length === 0 ? <p className="px-6 pb-6 text-sm">{empty}</p> : <ul className="px-2 pb-2 sm:px-3 sm:pb-3">{items.slice(0, ROWS).map(render)}</ul>

const SaleRow = ({ sale, children }: { sale: Sale; children: ReactNode }) => (
    <li>
        <Link
            href={`/sales/details?id=${sale.id}`}
            className="flex min-h-15 items-center justify-between gap-3 rounded-md px-3 py-1.5 transition-colors hover:bg-white/35"
        >
            <CarThumb model={sale.car_model} className="max-sm:w-13" />
            <span className="min-w-0 flex-1">
                <bdi className="line-clamp-2 text-sm font-semibold sm:line-clamp-1">{saleCar(sale)}</bdi>
                <bdi className="block truncate text-xs">{sale.customer_name}</bdi>
            </span>
            {children}
        </Link>
    </li>
)
