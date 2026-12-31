'use client'

import RecordDialog from '@/components/money/RecordDialog'
import { Button, Empty, FilterSelect, LoadState, Money, Page, Panel, Tabs } from '@/components/ui'
import { Stage, StageColor } from '@/components/ui/Stage'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { monthKey, summarize } from '@/lib/money'
import { Sale } from '@/lib/sales'
import { deleteTransaction, fetchOtherTransactions, fetchSales } from '@/lib/workflow-api'
import { clsx } from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'

type View = 'overview' | 'expense' | 'exchange'

export default function MoneyPage() {
    const { text, formatDate } = useText()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sales, others] = await Promise.all([fetchSales(), fetchOtherTransactions()])
        return { sales, others }
    })
    const [view, setView] = useKept<View>('money.view', 'overview')
    const [month, setMonth] = useKept('money.month', '')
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
                <div className="space-y-3">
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
                            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                                <Figure color="sun" order={0} wide label={text.money.toCollect} amount={summary.toCollect} />
                                <Figure color="brand" order={1} wide label={text.money.collected} amount={summary.collected} />
                                <Figure color="surface" order={2} label={text.money.soldTotal} hint={text.common.cars(summary.cars)} amount={summary.sold} />
                                <Figure
                                    color="surface"
                                    order={3}
                                    label={text.money.profit}
                                    hint={text.money.profitHint(summary.carsWithCost, summary.cars)}
                                    amount={summary.carsWithCost > 0 ? summary.profit : null}
                                />
                                <Figure color="surface" order={4} label={text.money.spent} amount={spent} />
                            </dl>
                            {!month && (
                                <Panel title={text.money.byMonth} flush>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="text-xs text-muted">
                                                <tr className="border-b border-line [&>th]:px-4 [&>th:first-child]:ps-6 [&>th:last-child]:pe-6 [&>th]:py-2.5 [&>th]:text-end [&>th]:font-normal [&>th:first-child]:text-start">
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
                                                        <tr key={key} className="[&>td]:px-4 [&>td:last-child]:pe-6 [&>td]:py-3 [&>td]:text-end">
                                                            <th scope="row" className="py-3 ps-6 pe-4 text-start font-medium whitespace-nowrap">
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

interface FigureProps {
    color: StageColor
    order: number
    label: string
    /** null when it cannot be known yet. */
    amount: number | null
    hint?: string
    wide?: boolean
}

const Figure = ({ color, order, label, amount, hint, wide }: FigureProps) => (
    <Stage color={color} order={order} className={clsx('p-5 sm:p-6', wide ? 'lg:col-span-3' : 'lg:col-span-2')}>
        <dt className={wide ? 'text-lg font-semibold' : 'text-sm'}>{label}</dt>
        <dd className={clsx('wide leading-none', wide ? 'mt-6 text-3xl sm:text-5xl' : 'mt-4 text-2xl')}>
            {amount === null ? '?' : <Money amount={amount} />}
        </dd>
        {hint && <dd className="mt-3 text-xs">{hint}</dd>}
    </Stage>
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
                        <li key={record.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:px-6">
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
