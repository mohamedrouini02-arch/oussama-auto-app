'use client'

import { Badge, buttonClass, Dialog, Empty, ErrorNote, Tabs, Textarea } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { followUpDate, isSameModel, Lead, leadBudget, leadCar, leadGroup, StockCar } from '@/lib/leads'
import { buildCarMessage, savedMessageLanguage, saveMessageLanguage } from '@/lib/messages'
import { whatsappLink } from '@/lib/phone'
import { stockCarName } from '@/lib/stock'
import { fetchLeads, logLeadOutcome } from '@/lib/workflow-api'
import { MessageCircle } from 'lucide-react'
import { useState } from 'react'

const canReceive = (lead: Lead) =>
    ['due', 'waiting', 'confirmed'].includes(leadGroup(lead)) && !!whatsappLink(lead.customer_phone)

export default function ShareCarDialog({ car, onClose }: { car: StockCar; onClose: () => void }) {
    const { text } = useText()
    const { error, run } = useAction()
    const { data: leads, error: loadError } = useAsyncData(fetchLeads)
    const [language, setLanguage] = useState(savedMessageLanguage)
    const [message, setMessage] = useState(() => buildCarMessage(car, language))
    const [opened, setOpened] = useState<number[]>([])

    // sort() is stable, so each half keeps the newest leads first.
    const clients = (leads || []).filter(canReceive).sort((a, b) => Number(isSameModel(b, car)) - Number(isSameModel(a, car)))

    const markSent = (lead: Lead) => {
        setOpened(ids => [...ids, lead.id])
        run(() => logLeadOutcome(lead.id, 'messaged', stockCarName(car), followUpDate(2)))
    }

    return (
        <Dialog title={text.stock.shareTitle} onClose={onClose}>
            <div className="space-y-4">
                <Tabs
                    label={text.settings.language}
                    value={language}
                    onChange={next => {
                        setLanguage(next)
                        saveMessageLanguage(next)
                        setMessage(buildCarMessage(car, next))
                    }}
                    options={[
                        { value: 'ar', label: text.message.arabic },
                        { value: 'fr', label: text.message.french },
                    ]}
                />
                <Textarea label={text.message.text} rows={7} dir={language === 'ar' ? 'rtl' : 'ltr'} value={message} onChange={event => setMessage(event.target.value)} />
                <p className="text-sm text-muted">{text.stock.shareHint}</p>
                <ErrorNote>{error || loadError}</ErrorNote>
                {leads && clients.length === 0 && <Empty>{text.stock.noClients}</Empty>}
                <ul className="divide-y divide-line">
                    {clients.slice(0, 60).map(lead => (
                        <li key={lead.id} className="flex items-center gap-3 py-2.5">
                            <span className="min-w-0 flex-1">
                                <span dir="auto" className="block truncate text-sm font-medium">
                                    {lead.customer_name}
                                </span>
                                <span className="block truncate text-xs text-muted">
                                    {keepNumbers([leadCar(lead), leadBudget(lead)].filter(Boolean).join(', '))}
                                </span>
                            </span>
                            {opened.includes(lead.id) && <Badge tone="ok">{text.stock.sent}</Badge>}
                            <a
                                href={whatsappLink(lead.customer_phone, message) || undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${text.common.whatsapp}: ${lead.customer_name}`}
                                className={buttonClass('whatsapp', true)}
                                onClick={() => !opened.includes(lead.id) && markSent(lead)}
                            >
                                <MessageCircle className="h-4 w-4" aria-hidden />
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </Dialog>
    )
}
