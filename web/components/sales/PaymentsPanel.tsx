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
    const [adding, setAdding] = useState(false)
    const paid = sale.paid_amount || 0
    const left = remaining(sale)
    const share = sale.amount ? Math.min(100, (paid / sale.amount) * 100) : 0

    return (
        <Panel
            title={text.sales.payments}
            aside={
                saleStage(sale) !== 'cancelled' && (
                    <Button small look={left > 0 ? 'primary' : 'plain'} onClick={() => setAdding(true)}>
                        {text.sales.addPayment}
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
            {adding && (
                <PaymentDialog
                    saleId={sale.id}
                    left={left}
                    onClose={() => setAdding(false)}
                    onSaved={async () => {
                        await onChanged()
                        setAdding(false)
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

interface PaymentDialogProps {
    saleId: string
    left: number
    onClose: () => void
    onSaved: () => Promise<unknown>
}

function PaymentDialog({ saleId, left, onClose, onSaved }: PaymentDialogProps) {
    const { text } = useText()
    const { busy, error, run, setError } = useAction()
    const [amount, setAmount] = useState(left > 0 ? String(left) : '')
    const [paidAt, setPaidAt] = useState(format(new Date(), 'yyyy-MM-dd'))
    const [method, setMethod] = useState('Espèce')
    const [note, setNote] = useState('')

    const save = (event: FormEvent) => {
        event.preventDefault()
        if (Number(amount) > left) {
            setError(text.sales.overPaid)
            return
        }
        run(async () => {
            await recordPayment(saleId, { amount: Number(amount), paidAt, method, note })
            await onSaved()
        })
    }

    return (
        <Dialog
            title={text.sales.addPayment}
            onClose={onClose}
            footer={
                <Button type="submit" form="payment-form" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            }
        >
            <form id="payment-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                <Input
                    className="sm:col-span-2"
                    label={text.sales.amount}
                    hint={
                        Number(amount) ? (
                            <Money amount={Number(amount)} millions />
                        ) : (
                            text.sales.refundHint
                        )
                    }
                    type="number"
                    step="any"
                    required
                    value={amount}
                    onChange={event => setAmount(event.target.value)}
                />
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
