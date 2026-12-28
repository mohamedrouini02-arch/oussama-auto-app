'use client'

import { Button, Dialog, ErrorNote, Input } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { deleteShift, Employee, saveShift, Shift } from '@/lib/team'
import { format } from 'date-fns'
import { FormEvent, useState } from 'react'

interface ShiftDialogProps {
    day: string
    employee: Employee
    shift?: Shift
    onClose: () => void
    onSaved: () => Promise<void>
}

const forInput = (value: string) => format(new Date(value), "yyyy-MM-dd'T'HH:mm")

export default function ShiftDialog({ day, employee, shift, onClose, onSaved }: ShiftDialogProps) {
    const { text } = useText()
    const { busy, error, run, setError } = useAction()
    const [arrived, setArrived] = useState(shift ? forInput(shift.clock_in) : `${day}T08:00`)
    const [left, setLeft] = useState(shift?.clock_out ? forInput(shift.clock_out) : '')

    const finish = async (action: Promise<unknown>) => {
        await action
        await onSaved()
        onClose()
    }

    const save = (event: FormEvent) => {
        event.preventDefault()
        if (left && left <= arrived) {
            setError(text.team.wrongOrder)
            return
        }
        const times = { clock_in: new Date(arrived).toISOString(), clock_out: left ? new Date(left).toISOString() : null }
        run(() => finish(saveShift(employee.id, times, shift?.id)))
    }

    return (
        <Dialog title={`${shift ? text.team.editShift : text.team.addShift}: ${employee.full_name}`} onClose={onClose}>
            <form onSubmit={save} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.team.in} type="datetime-local" required value={arrived} onChange={event => setArrived(event.target.value)} />
                    <Input label={text.team.out} type="datetime-local" value={left} onChange={event => setLeft(event.target.value)} />
                </div>
                <ErrorNote>{error}</ErrorNote>
                <div className="flex justify-end gap-2">
                    {shift && (
                        <ConfirmButton
                            label={text.common.delete}
                            question={text.team.deleteShift}
                            onConfirm={() => finish(deleteShift(shift.id))}
                        />
                    )}
                    <Button type="submit" look="primary" disabled={busy}>
                        {busy ? text.common.saving : text.common.save}
                    </Button>
                </div>
            </form>
        </Dialog>
    )
}
