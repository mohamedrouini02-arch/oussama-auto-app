'use client'

import { sourceName, statusName } from '@/components/leads/lead-text'
import {
    Badge,
    Button,
    ButtonLink,
    Dialog,
    Empty,
    ErrorNote,
    FilterSelect,
    LoadState,
    Page,
    Panel,
    SearchBox,
    Tabs,
} from '@/components/ui'
import { CarThumb } from '@/components/ui/CarCut'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { compareDueLeads, daysSince, Lead, leadBudget, leadCar, LeadGroup, leadGroup } from '@/lib/leads'
import { fetchLeads, logLeadOutcome } from '@/lib/workflow-api'
import { clsx } from 'clsx'
import { Phone, Plus } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

const GROUPS: LeadGroup[] = ['due', 'waiting', 'confirmed', 'reserved', 'active', 'delivered', 'lost']
const CLOSABLE: LeadGroup[] = ['due', 'waiting', 'confirmed']
const PAGE_SIZE = 50

const matchesSearch = (lead: Lead, search: string) => {
    const words = search.toLowerCase().trim()
    if (!words) return true
    const digits = words.replace(/\D/g, '')
    if (digits.length >= 4 && lead.customer_phone?.replace(/\D/g, '').includes(digits)) return true
    return [lead.customer_name, lead.reference_number, leadCar(lead), lead.customer_wilaya, lead.notes]
        .join(' ')
        .toLowerCase()
        .includes(words)
}

const sourceKey = (lead: Lead) => lead.source || ''

/** Distinct values with how often they occur, most frequent first. */
function countValues(values: string[]) {
    const counts = new Map<string, number>()
    for (const value of values) if (value) counts.set(value, (counts.get(value) || 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1])
}

export default function LeadsPage() {
    const { text, formatDate } = useText()
    const { data: leads, loading, error, reload } = useAsyncData(fetchLeads)
    const closing = useAction()
    const [group, setGroup] = useKept<LeadGroup>('leads.group', 'due')
    const [search, setSearch] = useKept('leads.search', '')
    const [model, setModel] = useKept('leads.model', '')
    const [source, setSource] = useKept('leads.source', '')
    const [selected, setSelected] = useState<number[]>([])
    const [confirming, setConfirming] = useState(false)
    const [limit, setLimit] = useKept('leads.limit', PAGE_SIZE)

    const { byGroup, models, sources } = useMemo(() => {
        const now = new Date()
        const groups = Object.fromEntries(GROUPS.map(name => [name, [] as Lead[]])) as Record<LeadGroup, Lead[]>
        for (const lead of leads || []) groups[leadGroup(lead, now)].push(lead)
        groups.due.sort(compareDueLeads)
        groups.waiting.sort((a, b) => (a.next_follow_up_at || '').localeCompare(b.next_follow_up_at || ''))
        return {
            byGroup: groups,
            models: countValues((leads || []).map(leadCar)),
            sources: countValues((leads || []).map(sourceKey)),
        }
    }, [leads])

    // A search looks through every group, so nobody has to know where a client is.
    const pool = search.trim() ? leads || [] : byGroup[group]
    const visible = pool.filter(
        lead => matchesSearch(lead, search) && (!model || leadCar(lead) === model) && (!source || sourceKey(lead) === source)
    )
    const canClose = !search.trim() && CLOSABLE.includes(group)

    const changeFilter = (change: () => void) => {
        change()
        setSelected([])
        setLimit(PAGE_SIZE)
    }

    const closeSelected = () =>
        closing.run(async () => {
            const results = await Promise.allSettled(selected.map(id => logLeadOutcome(id, 'lost')))
            const failed = selected.filter((_, index) => results[index].status === 'rejected')
            setSelected(failed)
            await reload()
            if (failed.length) throw new Error(text.leads.partlyClosed(selected.length - failed.length, selected.length))
            setConfirming(false)
        })

    return (
        <Page
            title={text.leads.title}
            actions={
                <>
                    {byGroup.due.length > 0 && (
                        <ButtonLink href="/orders/call" look="primary">
                            <Phone className="h-4 w-4" aria-hidden />
                            {text.today.startCalling}
                        </ButtonLink>
                    )}
                    <ButtonLink href="/orders/new">
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.leads.new}
                    </ButtonLink>
                </>
            }
        >
            {!leads ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.leads.title}
                        value={group}
                        onChange={value => changeFilter(() => setGroup(value))}
                        options={GROUPS.map(value => ({ value, label: text.leads.groups[value], count: byGroup[value].length }))}
                    />
                    <div className="flex flex-wrap gap-2">
                        <SearchBox value={search} onChange={value => changeFilter(() => setSearch(value))} />
                        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:flex">
                            <FilterSelect label={text.leads.anyModel} value={model} onChange={event => changeFilter(() => setModel(event.target.value))}>
                                <option value="">{text.leads.anyModel}</option>
                                {models.map(([name, count]) => (
                                    <option key={name} value={name}>
                                        {name} ({count})
                                    </option>
                                ))}
                            </FilterSelect>
                            <FilterSelect label={text.leads.anySource} value={source} onChange={event => changeFilter(() => setSource(event.target.value))}>
                                <option value="">{text.leads.anySource}</option>
                                {sources.map(([name, count]) => (
                                    <option key={name} value={name}>
                                        {sourceName(name, text)} ({count})
                                    </option>
                                ))}
                            </FilterSelect>
                        </div>
                    </div>

                    {canClose && visible.length > 0 && (
                        <div className="flex min-h-11 flex-wrap items-center gap-3 text-sm">
                            <label className="flex min-h-11 items-center gap-3 ps-4">
                                <input
                                    type="checkbox"
                                    className="h-5 w-5 accent-brand"
                                    checked={selected.length === visible.length}
                                    onChange={event => setSelected(event.target.checked ? visible.map(lead => lead.id) : [])}
                                />
                                {selected.length ? text.leads.selected(selected.length) : text.leads.selectAll}
                            </label>
                            {selected.length > 0 && (
                                <Button small look="danger" onClick={() => setConfirming(true)}>
                                    {text.leads.closeSelected}
                                </Button>
                            )}
                        </div>
                    )}

                    <Panel flush>
                        {visible.length === 0 ? (
                            <Empty>{text.leads.empty}</Empty>
                        ) : (
                            <ul className="divide-y divide-line">
                                {visible.slice(0, limit).map(lead => (
                                    <li key={lead.id} className="flex items-stretch">
                                        {canClose && (
                                            <label className="flex w-12 shrink-0 items-center justify-center">
                                                <input
                                                    type="checkbox"
                                                    aria-label={lead.customer_name || lead.reference_number}
                                                    className="h-5 w-5 accent-brand"
                                                    checked={selected.includes(lead.id)}
                                                    onChange={event =>
                                                        setSelected(ids => (event.target.checked ? [...ids, lead.id] : ids.filter(id => id !== lead.id)))
                                                    }
                                                />
                                            </label>
                                        )}
                                        <Link
                                            href={`/orders/details?id=${lead.id}`}
                                            className={clsx(
                                                'grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 pe-5 transition-colors hover:bg-raised md:grid-cols-[1.3fr_1.6fr_1fr_auto]',
                                                !canClose && 'ps-5'
                                            )}
                                        >
                                            <span className="min-w-0">
                                                <span dir="auto" className="block truncate font-medium">
                                                    {lead.customer_name}
                                                </span>
                                                <span className="flex flex-wrap gap-x-2 text-xs text-muted">
                                                    <bdi>{lead.customer_phone}</bdi>
                                                    {lead.customer_wilaya && <bdi>{lead.customer_wilaya}</bdi>}
                                                </span>
                                            </span>
                                            <span className="col-start-1 flex min-w-0 items-center gap-3 md:col-start-auto">
                                                {leadCar(lead) && <CarThumb model={leadCar(lead)} className="max-md:hidden" />}
                                                <span className="min-w-0">
                                                    <bdi className="block truncate text-sm">{leadCar(lead)}</bdi>
                                                    <bdi className="block truncate text-xs text-muted">{leadBudget(lead)}</bdi>
                                                </span>
                                            </span>
                                            <span className="col-start-1 text-xs text-muted md:col-start-auto">
                                                {text.leads.tries(lead.contact_attempts)}
                                                {lead.next_follow_up_at && (
                                                    <span className="block">
                                                        {text.leads.followUp}: {formatDate(lead.next_follow_up_at, { day: 'numeric', month: 'short' })}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="col-start-2 row-start-1 flex flex-col items-end gap-1 text-xs text-muted md:col-start-4">
                                                {text.common.daysAgo(daysSince(lead.created_at))}
                                                {(search.trim() || group === 'active') && <Badge>{statusName(lead.status, text)}</Badge>}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                    {visible.length > limit && (
                        <Button className="mx-auto flex" onClick={() => setLimit(limit + PAGE_SIZE)}>
                            {text.common.showMore}
                        </Button>
                    )}
                </div>
            )}

            {confirming && (
                <Dialog
                    title={text.leads.closeSelected}
                    onClose={() => setConfirming(false)}
                    footer={
                        <>
                            <Button onClick={() => setConfirming(false)}>{text.common.cancel}</Button>
                            <Button look="danger" disabled={closing.busy} onClick={closeSelected}>
                                {closing.busy ? text.common.saving : text.leads.closeSelected}
                            </Button>
                        </>
                    }
                >
                    <div className="space-y-3">
                        <p className="text-sm">{text.leads.closeConfirm(selected.length)}</p>
                        <ErrorNote>{closing.error}</ErrorNote>
                    </div>
                </Dialog>
            )}
        </Page>
    )
}
