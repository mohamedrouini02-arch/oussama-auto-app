'use client'

import ShipmentCard from '@/components/shipments/ShipmentCard'
import { Button, Dialog, Empty, ErrorNote, FilterSelect, Input, LoadState, Page, Panel, Tabs } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { isOpenSale, saleCar, saleStage } from '@/lib/sales'
import { createShipment, fetchSales, fetchShipments, updateSale } from '@/lib/workflow-api'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { FormEvent, useState } from 'react'

export default function ShipmentsPage() {
    const { text } = useText()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [shipments, sales] = await Promise.all([fetchShipments(), fetchSales()])
        return { shipments, sales: sales.filter(sale => saleStage(sale) !== 'cancelled') }
    })
    const assignment = useAction()
    const [view, setView] = useKept<'open' | 'archived'>('shipments.view', 'open')
    const [creating, setCreating] = useState(false)

    const open = data?.shipments.filter(shipment => !shipment.is_archived) || []
    const archived = data?.shipments.filter(shipment => shipment.is_archived) || []
    const visible = view === 'open' ? open : archived
    const unassigned = data?.sales.filter(sale => !sale.batch_name && isOpenSale(sale)) || []

    return (
        <Page
            title={text.shipments.title}
            actions={
                <Button look="primary" onClick={() => setCreating(true)}>
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.shipments.new}
                </Button>
            }
        >
            {!data ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.shipments.title}
                        value={view}
                        onChange={setView}
                        options={[
                            { value: 'open', label: text.shipments.open, count: open.length },
                            { value: 'archived', label: text.shipments.archived, count: archived.length },
                        ]}
                    />
                    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                        <div className="space-y-3">
                            {visible.length === 0 && (
                                <Panel flush>
                                    <Empty>{view === 'open' ? text.shipments.empty : text.common.none}</Empty>
                                </Panel>
                            )}
                            {visible.map(shipment => (
                                <ShipmentCard
                                    key={shipment.id}
                                    shipment={shipment}
                                    sales={data.sales.filter(sale => sale.batch_name === shipment.name)}
                                    onChanged={reload}
                                />
                            ))}
                        </div>
                        <Panel title={text.shipments.unassigned} flush>
                            <ErrorNote>{assignment.error}</ErrorNote>
                            {unassigned.length === 0 ? (
                                <Empty>{text.shipments.noUnassigned}</Empty>
                            ) : (
                                <ul className="divide-y divide-line">
                                    {unassigned.map(sale => (
                                        <li key={sale.id} className="space-y-2 px-5 py-3 sm:px-6">
                                            <Link href={`/sales/details?id=${sale.id}`} className="block hover:underline">
                                                <bdi className="block truncate text-sm font-medium">{saleCar(sale)}</bdi>
                                                <span className="block truncate text-xs text-muted">{sale.customer_name}</span>
                                            </Link>
                                            <FilterSelect
                                                label={`${text.shipments.choose}: ${saleCar(sale)}`}
                                                value=""
                                                disabled={assignment.busy}
                                                onChange={event =>
                                                    assignment.run(async () => {
                                                        await updateSale(sale.id, { batch_name: event.target.value })
                                                        await reload()
                                                    })
                                                }
                                            >
                                                <option value="">{text.shipments.choose}</option>
                                                {open.map(shipment => (
                                                    <option key={shipment.id}>{shipment.name}</option>
                                                ))}
                                            </FilterSelect>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                    </div>
                </div>
            )}
            {creating && <NewShipmentDialog onClose={() => setCreating(false)} onCreated={reload} />}
        </Page>
    )
}

function NewShipmentDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => Promise<unknown> }) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [name, setName] = useState('')

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            await createShipment(name)
            await onCreated()
            onClose()
        })
    }

    return (
        <Dialog
            title={text.shipments.new}
            onClose={onClose}
            footer={
                <Button type="submit" form="shipment-form" look="primary" disabled={busy || !name.trim()}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            }
        >
            <form id="shipment-form" onSubmit={save} className="space-y-3">
                <Input label={text.shipments.name} placeholder={text.shipments.namePlaceholder} required value={name} onChange={event => setName(event.target.value)} />
                <ErrorNote>{error}</ErrorNote>
            </form>
        </Dialog>
    )
}
