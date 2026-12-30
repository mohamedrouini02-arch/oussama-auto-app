'use client'

import { Button, Dialog, Empty, ErrorNote, Input, SearchBox, Tabs } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { isSameModel, Lead, leadCar, leadGroup, StockCar } from '@/lib/leads'
import { stockCarName } from '@/lib/stock'
import { assignCar, fetchLeads } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'
import { FormEvent, useId, useState } from 'react'

const isOpenLead = (lead: Lead) => ['due', 'waiting', 'confirmed'].includes(leadGroup(lead))

/** Confirmed clients first, then those who asked for this model. */
const rank = (lead: Lead, car: StockCar) => (leadGroup(lead) === 'confirmed' ? 2 : 0) + (isSameModel(lead, car) ? 1 : 0)

interface AssignCarDialogProps {
    car: StockCar
    status: 'reserved' | 'sold'
    onClose: () => void
    onSaved: () => Promise<unknown>
}

/** Reserves a car or marks it sold, for a lead or for a client who is not in the leads list. */
export default function AssignCarDialog({ car, status, onClose, onSaved }: AssignCarDialogProps) {
    const { text } = useText()
    const router = useRouter()
    const { isAdmin } = usePermissions()
    const { busy, error, run } = useAction()
    const { data: leads, error: loadError } = useAsyncData(fetchLeads)
    const [source, setSource] = useState<'other' | 'leads'>('other')
    const [name, setName] = useState('')
    const [phone, setPhone] = useState('')
    const [search, setSearch] = useState('')
    const formId = useId()
    const isSold = status === 'sold'
    const action = isSold ? text.stock.markSold : text.stock.reserve

    const words = search.toLowerCase().trim()
    const clients = (leads || [])
        .filter(lead => isOpenLead(lead) && [lead.customer_name, lead.customer_phone, leadCar(lead), lead.reference_number].join(' ').toLowerCase().includes(words))
        .sort((a, b) => rank(b, car) - rank(a, car))

    const saveForOther = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            await assignCar(car.id, status, { buyer: { name, phone } })
            await onSaved()
            onClose()
        })
    }

    const saveForLead = (lead: Lead) =>
        run(async () => {
            await assignCar(car.id, status, { orderId: lead.id })
            if (isAdmin) {
                router.push(`/sales/new?order_id=${lead.id}&car_id=${car.id}`)
                return
            }
            await onSaved()
            onClose()
        })

    return (
        <Dialog
            title={isSold ? text.stock.soldTitle : text.stock.reserveTitle}
            onClose={onClose}
            footer={
                source === 'other' && (
                    <>
                        <Button onClick={onClose}>{text.common.cancel}</Button>
                        <Button type="submit" form={formId} look="primary" disabled={busy}>
                            {busy ? text.common.saving : action}
                        </Button>
                    </>
                )
            }
        >
            <div className="space-y-4">
                <p className="text-sm text-muted">
                    <bdi>{stockCarName(car)}</bdi>
                </p>
                <Tabs
                    label={text.sales.client}
                    value={source}
                    onChange={setSource}
                    options={[
                        { value: 'other', label: text.stock.otherClient },
                        { value: 'leads', label: text.stock.leadClient },
                    ]}
                />
                <ErrorNote>{error || (source === 'leads' && loadError)}</ErrorNote>
                {source === 'other' ? (
                    <form id={formId} onSubmit={saveForOther} className="space-y-4">
                        <Input
                            label={isSold ? `${text.common.name} (${text.common.optional})` : text.common.name}
                            required={!isSold}
                            autoComplete="off"
                            value={name}
                            onChange={event => setName(event.target.value)}
                        />
                        <Input
                            label={`${text.common.phone} (${text.common.optional})`}
                            type="tel"
                            dir="ltr"
                            autoComplete="off"
                            value={phone}
                            onChange={event => setPhone(event.target.value)}
                        />
                        <p className="text-sm text-muted">{text.stock.otherClientHint}</p>
                    </form>
                ) : (
                    <>
                        {isAdmin && <p className="text-sm text-muted">{text.stock.leadClientHint}</p>}
                        <SearchBox value={search} onChange={setSearch} />
                        {leads && clients.length === 0 && <Empty>{text.leads.empty}</Empty>}
                        <ul className="divide-y divide-line">
                            {clients.slice(0, 40).map(lead => (
                                <li key={lead.id}>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => saveForLead(lead)}
                                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-start text-sm hover:bg-raised"
                                    >
                                        <span className="min-w-0">
                                            <span dir="auto" className="block truncate font-medium">
                                                {lead.customer_name}
                                            </span>
                                            <bdi className="block truncate text-xs text-muted">{leadCar(lead)}</bdi>
                                        </span>
                                        <span className="shrink-0 text-xs text-muted">{text.leads.groups[leadGroup(lead)]}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </Dialog>
    )
}
