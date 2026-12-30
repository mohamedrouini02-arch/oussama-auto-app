'use client'

import { statusName } from '@/components/leads/lead-text'
import LeadWorkspace from '@/components/leads/LeadWorkspace'
import OrderDocuments from '@/components/orders/OrderDocuments'
import { Badge, Button, ButtonLink, Empty, ErrorNote, LoadState, Page, Panel, Select } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { withQuery } from '@/components/ui/with-query'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { leadStatus } from '@/lib/leads'
import { SALE_STAGES } from '@/lib/sales'
import {
    deleteLead,
    fetchLeadActivities,
    fetchLeads,
    fetchSaleForOrder,
    fetchStock,
    logLeadOutcome,
    setOrderStatus,
} from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

const STATUSES = ['pending', ...SALE_STAGES, 'cancelled'] as const

function LeadDetails({ query }: { query: URLSearchParams }) {
    const { text, formatDate } = useText()
    const router = useRouter()
    const { isAdmin } = usePermissions()
    const { busy, error: actionError, run } = useAction()
    const id = Number(query.get('id'))
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [leads, stock, activities, sale] = await Promise.all([
            fetchLeads(),
            fetchStock(),
            fetchLeadActivities(id),
            fetchSaleForOrder(id),
        ])
        return { lead: leads.find(row => row.id === id), leads, stock, activities, sale }
    }, [id])
    const lead = data?.lead

    if (!data || !lead) {
        return (
            <Page title={text.leads.title} back={{ href: '/orders', label: text.leads.title }}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const status = leadStatus(lead)
    const reservedCar = data.stock.find(car => car.assigned_to_order === String(id))
    const change = (action: () => Promise<unknown>) => run(async () => {
        await action()
        await reload()
    })

    return (
        <Page
            title={<bdi>{lead.customer_name}</bdi>}
            subtitle={
                <Badge tone={status === 'cancelled' ? 'danger' : status === 'delivered' ? 'ok' : 'brand'}>{statusName(status, text)}</Badge>
            }
            back={{ href: '/orders', label: text.leads.title }}
            actions={
                <>
                    {data.sale ? (
                        <ButtonLink href={`/sales/details?id=${data.sale.id}`} look="primary">
                            {text.leads.openSale}
                        </ButtonLink>
                    ) : (
                        isAdmin &&
                        status !== 'cancelled' && (
                            <ButtonLink
                                href={`/sales/new?order_id=${id}${reservedCar ? `&car_id=${reservedCar.id}` : ''}`}
                                look={status === 'confirmed' ? 'primary' : 'plain'}
                            >
                                {text.leads.createSale}
                            </ButtonLink>
                        )
                    )}
                    {status === 'cancelled' && (
                        <Button disabled={busy} onClick={() => change(() => logLeadOutcome(id, 'reopened'))}>
                            {text.leads.reopen}
                        </Button>
                    )}
                    <ButtonLink href={`/orders/edit?id=${id}`}>{text.common.edit}</ButtonLink>
                </>
            }
        >
            <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <LeadWorkspace lead={lead} leads={data.leads} stock={data.stock} onSaved={reload} />
                <div className="space-y-3">
                    <ErrorNote>{actionError}</ErrorNote>
                    <Panel title={text.leads.history} flush>
                        {data.activities.length === 0 ? (
                            <Empty>{text.leads.noHistory}</Empty>
                        ) : (
                            <ol className="divide-y divide-line">
                                {data.activities.map(activity => (
                                    <li key={activity.id} className="px-5 py-3 text-sm sm:px-6">
                                        <div className="flex justify-between gap-3">
                                            <span className="font-medium">
                                                {(text.leads.history_outcomes as Record<string, string>)[activity.outcome]}
                                            </span>
                                            <time className="shrink-0 text-xs text-muted" dateTime={activity.created_at}>
                                                {formatDate(activity.created_at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                            </time>
                                        </div>
                                        {activity.note && (
                                            <p dir="auto" className="mt-1 whitespace-pre-line text-muted">
                                                {keepNumbers(activity.note)}
                                            </p>
                                        )}
                                        {activity.next_follow_up_at && (
                                            <p className="mt-1 text-xs text-muted">
                                                {text.leads.nextContact}: {formatDate(activity.next_follow_up_at)}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </Panel>
                    <OrderDocuments reference={lead.reference_number} />
                    {!data.sale && (
                        <Panel>
                            <Select
                                label={text.leads.status}
                                hint={text.leads.statusHint}
                                value={status}
                                disabled={busy}
                                onChange={event => change(() => setOrderStatus(id, event.target.value))}
                            >
                                {STATUSES.map(value => (
                                    <option key={value} value={value}>
                                        {statusName(value, text)}
                                    </option>
                                ))}
                            </Select>
                        </Panel>
                    )}
                    {isAdmin && !data.sale && (
                        <ConfirmButton
                            label={text.common.delete}
                            question={text.leads.deleteConfirm}
                            onConfirm={async () => {
                                await deleteLead(id)
                                router.push('/orders')
                            }}
                        />
                    )}
                </div>
            </div>
        </Page>
    )
}

export default withQuery(LeadDetails)
