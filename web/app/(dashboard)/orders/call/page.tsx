'use client'

import LeadWorkspace from '@/components/leads/LeadWorkspace'
import { Button, ButtonLink, LoadState, Page, Panel } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { dueLeads } from '@/lib/leads'
import { fetchLeads, fetchStock } from '@/lib/workflow-api'
import { useState } from 'react'

/** One client at a time: save what happened and the next one appears. */
export default function CallPage() {
    const { text } = useText()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [leads, stock] = await Promise.all([fetchLeads(), fetchStock()])
        return { leads, stock }
    })
    const [handled, setHandled] = useState<number[]>([])

    const queue = data ? dueLeads(data.leads).filter(lead => !handled.includes(lead.id)) : []
    const lead = queue[0]

    const next = () => {
        setHandled(ids => [...ids, lead.id])
        window.scrollTo({ top: 0 })
    }

    return (
        <Page
            title={lead ? lead.customer_name : text.today.callList}
            subtitle={lead && text.leads.queue(queue.length)}
            back={{ href: '/orders', label: text.leads.title }}
            actions={lead && <Button onClick={next}>{text.leads.skip}</Button>}
            narrow
        >
            {!data ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : lead ? (
                <LeadWorkspace key={lead.id} lead={lead} leads={data.leads} stock={data.stock} onSaved={outcome => outcome !== 'note' && next()} />
            ) : (
                <Panel>
                    <p className="mb-4 font-medium">{text.leads.queueDone}</p>
                    <ButtonLink href="/">{text.nav.today}</ButtonLink>
                </Panel>
            )}
        </Page>
    )
}
