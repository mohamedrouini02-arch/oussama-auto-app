'use client'

import { Dialog, Empty, ErrorNote, SearchBox } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { isSameModel, Lead, leadCar, leadGroup, StockCar } from '@/lib/leads'
import { fetchLeads, reserveCar } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const isOpenLead = (lead: Lead) => ['due', 'waiting', 'confirmed'].includes(leadGroup(lead))

/** Confirmed clients first, then those who asked for this model. */
const rank = (lead: Lead, car: StockCar) => (leadGroup(lead) === 'confirmed' ? 2 : 0) + (isSameModel(lead, car) ? 1 : 0)

export default function ReserveCarDialog({ car, onClose }: { car: StockCar; onClose: () => void }) {
    const { text } = useText()
    const router = useRouter()
    const { busy, error, run } = useAction()
    const { data: leads, error: loadError } = useAsyncData(fetchLeads)
    const [search, setSearch] = useState('')

    const words = search.toLowerCase().trim()
    const clients = (leads || [])
        .filter(lead => isOpenLead(lead) && [lead.customer_name, lead.customer_phone, leadCar(lead), lead.reference_number].join(' ').toLowerCase().includes(words))
        .sort((a, b) => rank(b, car) - rank(a, car))

    const reserve = (lead: Lead) =>
        run(async () => {
            await reserveCar(car.id, lead.id)
            router.push(`/sales/new?order_id=${lead.id}&car_id=${car.id}`)
        })

    return (
        <Dialog title={text.stock.reserveTitle} onClose={onClose}>
            <div className="space-y-4">
                <p className="text-sm text-muted">{text.stock.reserveHint}</p>
                <SearchBox value={search} onChange={setSearch} />
                <ErrorNote>{error || loadError}</ErrorNote>
                {leads && clients.length === 0 && <Empty>{text.leads.empty}</Empty>}
                <ul className="divide-y divide-line">
                    {clients.slice(0, 40).map(lead => (
                        <li key={lead.id}>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => reserve(lead)}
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
            </div>
        </Dialog>
    )
}
