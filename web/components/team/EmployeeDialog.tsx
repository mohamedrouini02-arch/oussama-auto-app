'use client'

import { Button, Dialog, ErrorNote, Input } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { deleteEmployee, Employee, saveEmployee } from '@/lib/team'
import { FormEvent, useState } from 'react'

interface EmployeeDialogProps {
    employee?: Employee
    onClose: () => void
    onSaved: () => Promise<void>
}

export default function EmployeeDialog({ employee, onClose, onSaved }: EmployeeDialogProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [name, setName] = useState(employee?.full_name || '')
    const [job, setJob] = useState(employee?.role || '')

    const finish = async (action: Promise<unknown>) => {
        await action
        await onSaved()
        onClose()
    }

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(() => finish(saveEmployee({ full_name: name.trim(), role: job.trim() }, employee?.id)))
    }

    return (
        <Dialog title={employee ? text.team.editPerson : text.team.addPerson} onClose={onClose}>
            <form onSubmit={save} className="space-y-4">
                <Input label={text.common.name} required value={name} onChange={event => setName(event.target.value)} />
                <Input label={text.team.job} value={job} onChange={event => setJob(event.target.value)} />
                <ErrorNote>{error}</ErrorNote>
                <div className="flex justify-end gap-2">
                    {employee && (
                        <ConfirmButton
                            label={text.common.delete}
                            question={text.team.deletePerson}
                            onConfirm={() => finish(deleteEmployee(employee.id))}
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
