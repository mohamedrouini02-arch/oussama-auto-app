'use client'

import { Button, Dialog, ErrorNote, Input, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { Sale } from '@/lib/sales'
import { saveExpense } from '@/lib/workflow-api'
import { format } from 'date-fns'
import { FormEvent, useState } from 'react'

export const EXPENSE_CATEGORIES = ['Shipping', 'Customs', 'Commission', 'Salaries', 'Rent', 'Maintenance', 'Marketing', 'Other'] as const

interface RecordDialogProps {
    kind: 'expense' | 'exchange'
    record?: Sale
    onClose: () => void
    onSaved: () => Promise<unknown>
}

export default function RecordDialog({ kind, record, onClose, onSaved }: RecordDialogProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [amount, setAmount] = useState(record ? String(record.amount) : '')
    const [rate, setRate] = useState(String(record?.exchange_rate_dzd_usdt || ''))
    const [category, setCategory] = useState(record?.category || 'Marketing')
    const [description, setDescription] = useState(record?.description || '')
    const [date, setDate] = useState(record ? record.transaction_date.slice(0, 10) : format(new Date(), 'yyyy-MM-dd'))
    const isExchange = kind === 'exchange'
    const usdt = Number(rate) > 0 ? Number(amount) / Number(rate) : 0

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            await saveExpense(
                {
                    category: isExchange ? 'Exchange' : category,
                    amount: Number(amount),
                    description: description.trim() || (isExchange ? 'Exchange DZD to USDT' : category),
                    transaction_date: date,
                    ...(isExchange && { exchange_rate_dzd_usdt: Number(rate), original_amount: usdt }),
                },
                record?.id
            )
            await onSaved()
            onClose()
        })
    }

    const titles = isExchange ? [text.money.newExchange, text.money.editExchange] : [text.money.newExpense, text.money.editExpense]

    return (
        <Dialog
            title={titles[record ? 1 : 0]}
            onClose={onClose}
            footer={
                <Button type="submit" form="record-form" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            }
        >
            <form id="record-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                <Input
                    label={isExchange ? text.money.dinars : text.sales.amount}
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={amount}
                    onChange={event => setAmount(event.target.value)}
                />
                {isExchange ? (
                    <Input
                        label={text.money.rate}
                        type="number"
                        min={1}
                        step="any"
                        required
                        hint={usdt > 0 && `${text.money.received}: ${usdt.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                        value={rate}
                        onChange={event => setRate(event.target.value)}
                    />
                ) : (
                    <Select label={text.money.category} value={category} onChange={event => setCategory(event.target.value)}>
                        {EXPENSE_CATEGORIES.map(value => (
                            <option key={value} value={value}>
                                {text.money.categories[value]}
                            </option>
                        ))}
                    </Select>
                )}
                <Input label={text.common.date} type="date" required value={date} onChange={event => setDate(event.target.value)} />
                <Input label={text.money.description} value={description} onChange={event => setDescription(event.target.value)} />
                <div className="sm:col-span-2">
                    <ErrorNote>{error}</ErrorNote>
                </div>
            </form>
        </Dialog>
    )
}
