'use client'

import RecordDialog from '@/components/money/RecordDialog'
import { Button, Empty, FilterSelect, LoadState, Money, Page, Panel, Tabs } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { monthKey, summarize } from '@/lib/money'
import { Sale } from '@/lib/sales'
import { deleteTransaction, fetchOtherTransactions, fetchSales } from '@/lib/workflow-api'
import { Plus } from 'lucide-react'
import { ReactNode, useState } from 'react'

type View = 'overview' | 'expense' | 'exchange'

export default function MoneyPage() {
    const { text, formatDate } = useText()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sales, others] = await Promise.all([fetchSales(), fetchOtherTransactions()])
        return { sales, others }
    })
    const [view, setView] = useState<View>('overview')
    const [month, setMonth] = useState('')
    const [dialog, setDialog] = useState<{ kind: 'expense' | 'exchange'; record?: Sale } | null>(null)

    const inMonth = (row: Sale) => !month || monthKey(row.transaction_date) === month
    const months = data
        ? [...new Set([...data.sales, ...data.others].map(row => monthKey(row.transaction_date)))].sort().reverse()
        : []
    const sales = data?.sales.filter(inMonth) || []
    const others = data?.others.filter(inMonth) || []
    // Changing dinars into USDT moves money, it does not spend it.
    const exchanges = others.filter(row => row.category === 'Exchange')
    const expenses = others.filter(row => row.category !== 'Exchange' && row.type === 'Expense')
    const summary = summarize(sales)
    const spent = expenses.reduce((sum, row) => sum + row.amount, 0)
    const monthName = (key: string) => formatDate(`${key}-01`, { month: 'long', year: 'numeric' })

    return (
        <Page
            title={text.money.title}
            actions={
                <>
                    <Button onClick={() => setDialog({ kind: 'expense' })}>
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.money.newExpense}
                    </Button>
                    <Button onClick={() => setDialog({ kind: 'exchange' })}>
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.money.newExchange}
                    </Button>
                </>
            }
        >
            {!data ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Tabs
                            label={text.money.title}
                            value={view}
                            onChange={setView}
                            options={[
                                { value: 'overview', label: text.money.overview },
                                { value: 'expense', label: text.money.expenses, count: expenses.length },
                                { value: 'exchange', label: text.money.exchange, count: exchanges.length },
                            ]}
                        />
                        <FilterSelect label={text.money.month} value={month} onChange={event => setMonth(event.target.value)}>
                            <option value="">{text.money.allMonths}</option>
                            {months.map(key => (
                                <option key={key} value={key}>
                                    {monthName(key)}
                                </option>
                            ))}
                        </FilterSelect>
                    </div>

                    {view === 'overview' && (
                        <>
                            <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
                                <Figure label={text.money.soldTotal} hint={text.common.cars(summary.cars)}>
                                    <Money amount={summary.sold} millions />
                                </Figure>
                                <Figure label={text.money.collected}>
                                    <Money amount={summary.collected} millions />
                                </Figure>
                                <Figure label={text.money.toCollect}>
                                    <Money amount={summary.toCollect} millions className={summary.toCollect > 0 ? 'text-brand-text' : undefined} />
                                </Figure>
                                <Figure label={text.money.profit} hint={text.money.profitHint(summary.carsWithCost, summary.cars)}>
                                    {summary.carsWithCost > 0 ? <Money amount={summary.profit} millions /> : <span className="text-muted">?</span>}
                                </Figure>
                                <Figure label={text.money.spent}>
                                    <Money amount={spent} millions />
                                </Figure>
                                <div className="hidden bg-surface lg:block" />
                            </dl>
                            {!month && (
                                <Panel title={text.money.byMonth} flush>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="text-xs text-muted">
                                                <tr className="border-b border-line [&>th]:px-4 [&>th]:py-2.5 [&>th]:text-end [&>th]:font-normal [&>th:first-child]:text-start">
                                                    <th>{text.money.month}</th>
                                                    <th>{text.money.carsColumn}</th>
                                                    <th>{text.money.soldTotal}</th>
                                                    <th>{text.money.collected}</th>
                                                    <th>{text.money.toCollect}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-line">
                                                {months.map(key => {
                                                    const row = summarize(data.sales.filter(sale => monthKey(sale.transaction_date) === key))
                                                    return (
                                                        <tr key={key} className="[&>td]:px-4 [&>td]:py-3 [&>td]:text-end">
                                                            <th scope="row" className="px-4 py-3 text-start font-medium whitespace-nowrap">
                                                                {monthName(key)}
                                                            </th>
                                                            <td className="tabular-nums">{row.cars}</td>
                                                            <td><Money amount={row.sold} /></td>
                                                            <td><Money amount={row.collected} /></td>
                                                            <td className={row.toCollect > 0 ? 'text-brand-text' : 'text-muted'}>
                                                                <Money amount={row.toCollect} />
                                                            </td>
                                                        </tr>
                                                    )
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </Panel>
                            )}
                        </>
                    )}

                    {view !== 'overview' && (
                        <RecordList
                            records={view === 'expense' ? expenses : exchanges}
                            empty={view === 'expense' ? text.money.noExpenses : text.money.noExchanges}
                            onEdit={record => setDialog({ kind: view, record })}
                            onDeleted={reload}
                        />
                    )}
                </div>
            )}
            {dialog && <RecordDialog kind={dialog.kind} record={dialog.record} onClose={() => setDialog(null)} onSaved={reload} />}
        </Page>
    )
}

const Figure = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
    <div className="bg-surface px-4 py-4 sm:px-5">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="mt-1 font-display text-xl font-semibold">{children}</dd>
        {hint && <dd className="mt-1 text-xs text-muted">{hint}</dd>}
    </div>
)

interface RecordListProps {
    records: Sale[]
    empty: string
    onEdit: (record: Sale) => void
    onDeleted: () => Promise<unknown>
}

function RecordList({ records, empty, onEdit, onDeleted }: RecordListProps) {
    const { text, formatDate } = useText()
    const categories: Record<string, string> = text.money.categories

    return (
        <Panel flush>
            {records.length === 0 ? (
                <Empty>{empty}</Empty>
            ) : (
                <ul className="divide-y divide-line">
                    {records.map(record => (
                        <li key={record.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                            <span className="min-w-0 flex-1">
                                <span dir="auto" className="block truncate text-sm font-medium">
                                    {record.description}
                                </span>
                                <span className="text-xs text-muted">
                                    {[categories[record.category], formatDate(record.transaction_date)].filter(Boolean).join(', ')}
                                </span>
                            </span>
                            <span className="text-end">
                                <Money amount={record.amount} className="block text-sm font-medium" />
                                {record.category === 'Exchange' && record.original_amount && (
                                    <bdi className="text-xs text-muted">
                                        {record.original_amount.toLocaleString('en-US', { maximumFractionDigits: 2 })} USDT
                                    </bdi>
                                )}
                            </span>
                            <span className="flex gap-2">
                                <Button small onClick={() => onEdit(record)}>
                                    {text.common.edit}
                                </Button>
                                <ConfirmButton
                                    small
                                    label={text.common.delete}
                                    question={text.money.deleteConfirm}
                                    onConfirm={async () => {
                                        await deleteTransaction(record.id)
                                        await onDeleted()
                                    }}
                                />
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </Panel>
    )
}
