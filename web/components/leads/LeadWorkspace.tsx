'use client'

import { sourceName } from '@/components/leads/lead-text'
import OutcomeForm, { ContactOutcome } from '@/components/leads/OutcomeForm'
import MessageComposer from '@/components/MessageComposer'
import { Badge, Button, buttonClass, Empty, Fact, Money, Panel } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { isAvailable, isSameModel, Lead, leadBudget, leadCar, LeadOutcome, StockCar } from '@/lib/leads'
import { buildCarMessage, LEAD_MESSAGES, savedMessageLanguage } from '@/lib/messages'
import { isSamePhone, whatsappLink } from '@/lib/phone'
import { MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface LeadWorkspaceProps {
    lead: Lead
    leads: Lead[]
    stock: StockCar[]
    onSaved: (outcome: LeadOutcome) => void
}

/** Everything needed while talking to one client: who, what they want, what we have, what happened. */
export default function LeadWorkspace({ lead, leads, stock, onSaved }: LeadWorkspaceProps) {
    const { text, formatDate } = useText()
    const [composing, setComposing] = useState(false)
    const [outcome, setOutcome] = useState<ContactOutcome | null>(null)

    const matches = stock.filter(car => isAvailable(car) && isSameModel(lead, car))
    const otherRequests = leads.filter(other => other.id !== lead.id && isSamePhone(other.customer_phone, lead.customer_phone))

    return (
        <div className="space-y-4">
            <Panel>
                <div className="mb-5 grid grid-cols-2 gap-2 sm:flex">
                    <a href={`tel:${lead.customer_phone}`} className={buttonClass('primary')}>
                        <Phone className="h-4 w-4" aria-hidden />
                        {text.common.call}
                    </a>
                    <Button look="whatsapp" onClick={() => setComposing(true)}>
                        <MessageCircle className="h-4 w-4" aria-hidden />
                        {text.common.whatsapp}
                    </Button>
                    <span dir="ltr" className="col-span-2 self-center text-center text-lg font-medium tabular-nums sm:ms-2">
                        {lead.customer_phone}
                    </span>
                </div>
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Fact label={text.leads.wants}>{leadCar(lead)}</Fact>
                    <Fact label={text.leads.budget}>{leadBudget(lead)}</Fact>
                    <Fact label={text.common.wilaya}>{lead.customer_wilaya}</Fact>
                    <Fact label={text.leads.received}>{formatDate(lead.created_at)}</Fact>
                    <Fact label={text.leads.source}>{sourceName(lead.source, text)}</Fact>
                    <Fact label={text.leads.reference}>
                        <bdi>{lead.reference_number}</bdi>
                    </Fact>
                </dl>
                {lead.notes && (
                    <p dir="auto" className="mt-4 rounded-md bg-raised p-3 text-sm whitespace-pre-line">
                        {lead.notes}
                    </p>
                )}
                {otherRequests.length > 0 && (
                    <p className="mt-4 text-sm text-warn">
                        {text.leads.repeat(otherRequests.length)}:{' '}
                        {otherRequests.map((other, index) => (
                            <span key={other.id}>
                                {index > 0 && ', '}
                                <Link className="underline" href={`/orders/details?id=${other.id}`}>
                                    {leadCar(other) || other.reference_number}
                                </Link>
                            </span>
                        ))}
                    </p>
                )}
            </Panel>

            <OutcomeForm orderId={lead.id} outcome={outcome} onOutcomeChange={setOutcome} onSaved={onSaved} />

            <Panel title={text.leads.matching} aside={matches.length > 0 && <Badge tone="ok">{matches.length}</Badge>} flush>
                {matches.length === 0 ? (
                    <Empty>{text.leads.noMatching}</Empty>
                ) : (
                    <ul className="divide-y divide-line">
                        {matches.map(car => {
                            const link = whatsappLink(lead.customer_phone, buildCarMessage(car, savedMessageLanguage()))
                            return (
                                <li key={car.id} className="flex items-center gap-3 px-4 py-3">
                                    <Link href={`/inventory/details?id=${car.id}`} className="min-w-0 flex-1 hover:underline">
                                        <span className="block text-sm font-medium">
                                            {car.brand} {car.model} {car.year}
                                        </span>
                                        <span className="text-xs text-muted">
                                            {[car.color, car.mileage && `${car.mileage.toLocaleString('en-US')} km`].filter(Boolean).join(', ')}
                                        </span>
                                    </Link>
                                    <Money amount={car.selling_price || 0} className="text-sm font-medium" />
                                    {link && (
                                        <a
                                            href={link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={text.stock.share}
                                            className={buttonClass('whatsapp', true)}
                                            onClick={() => setOutcome('messaged')}
                                        >
                                            <MessageCircle className="h-4 w-4" aria-hidden />
                                        </a>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                )}
            </Panel>

            {composing && (
                <MessageComposer
                    phone={lead.customer_phone}
                    data={{ name: lead.customer_name, car: leadCar(lead), reference: lead.reference_number }}
                    kinds={LEAD_MESSAGES}
                    initialKind={lead.contact_attempts === 0 ? 'first' : lead.contact_attempts < 3 ? 'follow_up' : 'last_try'}
                    onClose={() => setComposing(false)}
                    onOpened={() => setOutcome('messaged')}
                />
            )}
        </div>
    )
}
