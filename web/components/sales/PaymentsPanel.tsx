'use client'

import { Button, Dialog, Empty, ErrorNote, Input, Money, Panel, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { remaining, Sale, SalePayment, saleStage } from '@/lib/sales'
import { recordPayment } from '@/lib/workflow-api'
import { format } from 'date-fns'
import { FormEvent, useState } from 'react'

interface PaymentsPanelProps {
    sale: Sale
    payments: SalePayment[]
    onChanged: () => Promise<unknown>
}

export default function PaymentsPanel({ sale, payments, onChanged }: PaymentsPanelProps) {
    const { text, formatDate } = useText()
    const [dialog, setDialog] = useState<PaymentKind | null>(null)
    const paid = sale.paid_amount || 0
    const left = remaining(sale)
    const isCancelled = saleStage(sale) === 'cancelled'
    const share = sale.amount ? Math.min(100, (paid / sale.amount) * 100) : 0

    return (
        <Panel
            title={text.sales.payments}
            aside={
                left === 0 &&
                !isCancelled && (
                    <Button small onClick={() => setDialog('correction')}>
                        {text.sales.correctPayment}
                    </Button>
                )
            }
            flush
        >
            <div className="px-5 pt-3 pb-5 sm:px-6">
                <p className="text-xs text-muted">{left > 0 ? text.sales.left : text.sales.fullyPaid}</p>
                <Money amount={left > 0 ? left : sale.amount} millions className="wide text-3xl whitespace-normal sm:text-4xl" />
                <div className="mt-5 h-3 overflow-hidden rounded-full bg-raised" aria-hidden>
                    <div className="h-full rounded-full bg-ok transition-[width] duration-300 ease-glide" style={{ width: `${share}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-muted">
                    <span>
                        {text.sales.paid}: <Money amount={paid} className="text-ink" />
                    </span>
                    <span>
                        {text.sales.price}: <Money amount={sale.amount} className="text-ink" />
                    </span>
                </div>
                {left > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-2">
                        <Button look="primary" onClick={() => setDialog('part')}>
                            {text.sales.addPayment}
                        </Button>
                        <Button onClick={() => setDialog('full')}>{text.sales.fullPayment}</Button>
                    </div>
                )}
            </div>
            {payments.length === 0 ? (
                <Empty>{text.sales.noPayments}</Empty>
            ) : (
                <ul className="mx-2 mb-2 space-y-1">
                    {payments.map(payment => (
                        <li key={payment.id} className="flex items-start justify-between gap-4 rounded-md bg-field px-4 py-3 text-sm">
                            <span className="min-w-0">
                                <span className="block">{formatDate(payment.paid_at)}</span>
                                <span dir="auto" className="block text-xs text-muted">
                                    {payment.note === 'opening' ? text.sales.opening : [methodName(payment.method, text.sales), payment.note].filter(Boolean).join(', ')}
                                </span>
                            </span>
                            <Money amount={payment.amount} className={payment.amount < 0 ? 'font-medium text-danger' : 'font-medium'} />
                        </li>
                    ))}
                </ul>
            )}
            {dialog && (
                <PaymentDialog
                    kind={dialog}
                    saleId={sale.id}
                    paid={paid}
                    left={left}
                    onClose={() => setDialog(null)}
                    onSaved={async () => {
                        await onChanged()
                        setDialog(null)
                    }}
                />
            )}
        </Panel>
    )
}

const methodName = (method: string | null, names: { cash: string; transfer: string }) => {
    if (!method) return ''
    return /esp|cash/i.test(method) ? names.cash : names.transfer
}

/** A sum added to what is already paid, everything still owed, or a refund on a sale that is fully paid. */
type PaymentKind = 'part' | 'full' | 'correction'

interface PaymentDialogProps {
    kind: PaymentKind
    saleId: string
    paid: number
    left: number
    onClose: () => void
    onSaved: () => Promise<unknown>
}

function PaymentDialog({ kind, saleId, paid, left, onClose, onSaved }: PaymentDialogProps) {
    const { text } = useText()
    const { busy, error, run, setError } = useAction()
    const [typed, setTyped] = useState('')
    const [paidAt, setPaidAt] = useState(format(new Date(), 'yyyy-MM-dd'))
    const [method, setMethod] = useState('Espèce')
    const [note, setNote] = useState('')
    const amount = kind === 'full' ? left : Number(typed)
    const title = { part: text.sales.addPayment, full: text.sales.fullPayment, correction: text.sales.correctPayment }[kind]

    const save = (event: FormEvent) => {
        event.preventDefault()
        if (amount > left) {
            setError(text.sales.overLeft)
            return
        }
        run(async () => {
            await recordPayment(saleId, { amount, paidAt, method, note })
            await onSaved()
        })
    }

    return (
        <Dialog
            title={title}
            onClose={onClose}
            footer={
                <Button type="submit" form="payment-form" look="primary" disabled={busy}>
                    {busy ? text.common.saving : title}
                </Button>
            }
        >
            <form id="payment-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                {kind !== 'full' && (
                    <Input
                        className="sm:col-span-2"
                        label={text.sales.amount}
                        hint={text.sales.refundHint}
                        type="number"
                        step="any"
                        required
                        autoFocus
                        value={typed}
                        onChange={event => setTyped(event.target.value)}
                    />
                )}
                <dl className="space-y-2 rounded-md bg-field px-4 py-3 text-sm sm:col-span-2">
                    <SumLine label={text.sales.paidSoFar} amount={paid} />
                    <SumLine label={text.sales.thisPayment} amount={amount} />
                    <SumLine label={text.sales.totalPaid} amount={paid + amount} strong />
                    <SumLine label={text.sales.left} amount={left - amount} />
                </dl>
                <Input label={text.common.date} type="date" required value={paidAt} onChange={event => setPaidAt(event.target.value)} />
                <Select label={text.sales.method} value={method} onChange={event => setMethod(event.target.value)}>
                    <option value="Espèce">{text.sales.cash}</option>
                    <option value="Carte bancaire / Virement">{text.sales.transfer}</option>
                </Select>
                <Input className="sm:col-span-2" label={text.common.note} value={note} onChange={event => setNote(event.target.value)} />
                <div className="sm:col-span-2">
                    <ErrorNote>{error}</ErrorNote>
                </div>
            </form>
        </Dialog>
    )
}

const SumLine = ({ label, amount, strong = false }: { label: string; amount: number; strong?: boolean }) => (
    <div className={strong ? 'flex items-baseline justify-between gap-4 text-base font-semibold' : 'flex items-baseline justify-between gap-4'}>
        <dt className={strong ? undefined : 'text-muted'}>{label}</dt>
        <dd>
            <Money amount={amount} millions />
        </dd>
    </div>
)
