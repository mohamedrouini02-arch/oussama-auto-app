'use client'

import MessageComposer from '@/components/MessageComposer'
import { Badge, Button, ButtonLink, Dialog, Empty, ErrorNote, Input, Money, Panel } from '@/components/ui'
import { RouteLine } from '@/components/ui/RouteLine'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { MessageKind, SALE_MESSAGES } from '@/lib/messages'
import { remaining, Sale, SALE_STAGES, saleCar, SaleStage, saleStage, Shipment, ShipmentStatus } from '@/lib/sales'
import { renameShipment, setShipmentStatus, updateSale, updateShipment } from '@/lib/workflow-api'
import { MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { FormEvent, useState } from 'react'

const stageRank = (stage: string) => (SALE_STAGES as readonly string[]).indexOf(stage)
const slashDate = (date: string | null) => date?.split('-').reverse().join('/')

interface ShipmentCardProps {
    shipment: Shipment
    sales: Sale[]
    onChanged: () => Promise<unknown>
}

export default function ShipmentCard({ shipment, sales, onChanged }: ShipmentCardProps) {
    const { text, formatDate } = useText()
    const { busy, error, run } = useAction()
    const [nextStatus, setNextStatus] = useState<ShipmentStatus | null>(null)
    const [editing, setEditing] = useState(false)
    const [messageTo, setMessageTo] = useState<Sale | null>(null)
    const [notice, setNotice] = useState('')

    const status = shipment.status as ShipmentStatus
    const facts = [shipment.carrier, shipment.vessel, shipment.tracking_number].filter(Boolean).join(', ')
    const left = sales.reduce((sum, sale) => sum + remaining(sale), 0)
    const behind = nextStatus ? sales.filter(sale => stageRank(saleStage(sale)) < stageRank(nextStatus)).length : 0

    const move = () =>
        run(async () => {
            if (!nextStatus) return
            const moved = await setShipmentStatus(shipment.id, nextStatus)
            await onChanged()
            setNotice(text.shipments.moved(moved))
            setNextStatus(null)
        })

    return (
        <Panel
            title={
                <span className="flex flex-wrap items-center gap-2">
                    <bdi>{shipment.name}</bdi>
                    <Badge tone={status === 'delivered' ? 'ok' : status === 'preparing' ? 'neutral' : 'brand'}>{text.stage[status]}</Badge>
                </span>
            }
            aside={
                <Button small look="quiet" onClick={() => setEditing(true)}>
                    {text.common.edit}
                </Button>
            }
            flush
        >
            <div className="space-y-4 p-4 sm:p-5">
                <RouteLine
                    stage={status}
                    from="shipped"
                    disabled={busy}
                    onSelect={stage => {
                        setNotice('')
                        setNextStatus(stage as ShipmentStatus)
                    }}
                />
                {notice && (
                    <p role="status" className="text-sm text-ok">
                        {notice}
                    </p>
                )}
                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted">
                    <span>
                        {facts}
                        {status === 'preparing' && shipment.files_deadline && ` ${text.shipments.deadline}: ${formatDate(shipment.files_deadline)}`}
                        {shipment.departure_date && ` ${text.shipments.departure}: ${formatDate(shipment.departure_date)}`}
                    </span>
                    {shipment.eta && (
                        <span>
                            {text.shipments.eta}: <span className="font-medium text-ink">{formatDate(shipment.eta)}</span>
                        </span>
                    )}
                </div>
            </div>
            <details className="group border-t border-line" open={sales.length > 0 && sales.length <= 6}>
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 text-sm font-medium hover:bg-raised sm:px-5">
                    {text.common.cars(sales.length)}
                    {left > 0 && (
                        <span className="text-xs font-normal text-muted">
                            {text.sales.left}: <Money amount={left} />
                        </span>
                    )}
                </summary>
                {sales.length === 0 ? (
                    <Empty>{text.shipments.noCars}</Empty>
                ) : (
                    <ul className="divide-y divide-line border-t border-line">
                        {sales.map(sale => (
                            <li key={sale.id} className="flex items-center gap-2 px-4 py-2.5 sm:px-5">
                                <Link href={`/sales/details?id=${sale.id}`} className="min-w-0 flex-1 hover:underline">
                                    <bdi className="block truncate text-sm font-medium">{saleCar(sale)}</bdi>
                                    <span className="block truncate text-xs text-muted">
                                        <bdi>{sale.customer_name}</bdi>, {text.stage[saleStage(sale)]}
                                        {!sale.car_vin && <span className="text-warn">, {text.sales.missing.vin}: {text.sales.missingFile}</span>}
                                    </span>
                                </Link>
                                <Button small aria-label={`${text.shipments.tell}: ${sale.customer_name}`} onClick={() => setMessageTo(sale)}>
                                    <MessageCircle className="h-4 w-4" aria-hidden />
                                </Button>
                                <Button
                                    small
                                    look="quiet"
                                    disabled={busy}
                                    onClick={() =>
                                        run(async () => {
                                            await updateSale(sale.id, { batch_name: null })
                                            await onChanged()
                                        })
                                    }
                                >
                                    {text.shipments.remove}
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </details>
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-4 sm:px-5">
                <ButtonLink small href={`/finance/batch-export?batch=${encodeURIComponent(shipment.name)}`}>
                    {text.shipments.manifest}
                </ButtonLink>
                <Button
                    small
                    look="quiet"
                    disabled={busy}
                    onClick={() =>
                        run(async () => {
                            await updateShipment(shipment.id, { is_archived: !shipment.is_archived })
                            await onChanged()
                        })
                    }
                >
                    {shipment.is_archived ? text.shipments.unarchive : text.shipments.archive}
                </Button>
                {!nextStatus && <ErrorNote>{error}</ErrorNote>}
            </div>

            {nextStatus && (
                <Dialog
                    title={text.sales.moveTo(text.stage[nextStatus])}
                    onClose={() => setNextStatus(null)}
                    footer={
                        <>
                            <Button onClick={() => setNextStatus(null)}>{text.common.cancel}</Button>
                            <Button look="primary" disabled={busy} onClick={move}>
                                {busy ? text.common.saving : text.sales.moveTo(text.stage[nextStatus])}
                            </Button>
                        </>
                    }
                >
                    <div className="space-y-3 text-sm">
                        <p>{text.shipments.moveConfirm(text.stage[nextStatus], behind)}</p>
                        <p className="text-muted">{text.shipments.moveHint}</p>
                        <ErrorNote>{error}</ErrorNote>
                    </div>
                </Dialog>
            )}
            {editing && <TripDialog shipment={shipment} onClose={() => setEditing(false)} onChanged={onChanged} />}
            {messageTo && (
                <MessageComposer
                    phone={messageTo.customer_phone}
                    data={{
                        name: messageTo.customer_name,
                        car: saleCar(messageTo),
                        vin: messageTo.car_vin,
                        remaining: remaining(messageTo),
                        eta: slashDate(shipment.eta),
                    }}
                    kinds={SALE_MESSAGES}
                    initialKind={messageKind(saleStage(messageTo))}
                    onClose={() => setMessageTo(null)}
                />
            )}
        </Panel>
    )
}

const messageKind = (stage: SaleStage): MessageKind =>
    (SALE_MESSAGES as readonly string[]).includes(stage) ? (stage as MessageKind) : 'documents'

const TRIP_FIELDS = ['carrier', 'vessel', 'tracking_number', 'files_deadline', 'departure_date', 'eta'] as const

function TripDialog({ shipment, onClose, onChanged }: { shipment: Shipment; onClose: () => void; onChanged: () => Promise<unknown> }) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [fields, setFields] = useState(
        () =>
            Object.fromEntries((['name', ...TRIP_FIELDS] as const).map(name => [name, shipment[name] || ''])) as Record<
                'name' | (typeof TRIP_FIELDS)[number],
                string
            >
    )
    const bind = (name: keyof typeof fields) => ({
        value: fields[name],
        onChange: (event: { target: { value: string } }) => setFields(current => ({ ...current, [name]: event.target.value })),
    })

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            await updateShipment(shipment.id, Object.fromEntries(TRIP_FIELDS.map(name => [name, fields[name].trim() || null])))
            if (fields.name.trim() !== shipment.name) await renameShipment(shipment, fields.name)
            await onChanged()
            onClose()
        })
    }

    return (
        <Dialog
            title={text.shipments.details}
            onClose={onClose}
            footer={
                <Button type="submit" form="trip-form" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            }
        >
            <form id="trip-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                <Input className="sm:col-span-2" label={text.shipments.name} required {...bind('name')} />
                <Input label={text.shipments.carrier} {...bind('carrier')} />
                <Input label={text.shipments.vessel} {...bind('vessel')} />
                <Input className="sm:col-span-2" label={text.shipments.tracking} dir="ltr" {...bind('tracking_number')} />
                <Input className="sm:col-span-2" label={text.shipments.deadline} type="date" {...bind('files_deadline')} />
                <Input label={text.shipments.departure} type="date" {...bind('departure_date')} />
                <Input label={text.shipments.eta} type="date" min={fields.departure_date || undefined} {...bind('eta')} />
                <div className="sm:col-span-2">
                    <ErrorNote>{error}</ErrorNote>
                </div>
            </form>
        </Dialog>
    )
}
