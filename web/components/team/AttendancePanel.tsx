'use client'

import EmployeeDialog from '@/components/team/EmployeeDialog'
import ShiftDialog from '@/components/team/ShiftDialog'
import { Badge, Button, Empty, ErrorNote, Input, LoadState, Panel } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { Employee, fetchEmployees, fetchShifts, saveShift, Shift } from '@/lib/team'
import { addDays, format, parseISO } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'

const time = (value: string) => format(new Date(value), 'HH:mm')

export default function AttendancePanel() {
    const { text } = useText()
    const today = format(new Date(), 'yyyy-MM-dd')
    const [day, setDay] = useKept('team.day', today)
    const [editedEmployee, setEditedEmployee] = useState<Employee | 'new' | null>(null)
    const [editedShift, setEditedShift] = useState<{ employee: Employee; shift?: Shift } | null>(null)
    const { busy, error: saveError, run } = useAction()
    const { data, loading, error, reload } = useAsyncData(async () => {
        const from = parseISO(day)
        const [employees, shifts] = await Promise.all([fetchEmployees(), fetchShifts(from, addDays(from, 1))])
        return { employees, shifts }
    }, [day])

    if (!data) return <LoadState loading={loading} error={error} onRetry={reload} />

    const clock = (employee: Employee, open?: Shift) =>
        run(async () => {
            const now = new Date().toISOString()
            await saveShift(employee.id, open ? { clock_in: open.clock_in, clock_out: now } : { clock_in: now, clock_out: null }, open?.id)
            await reload()
        })

    return (
        <>
            <div className="flex flex-wrap items-end justify-between gap-3">
                <Input label={text.common.date} type="date" required max={today} value={day} onChange={event => event.target.value && setDay(event.target.value)} />
                <Button onClick={() => setEditedEmployee('new')}>
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.team.addPerson}
                </Button>
            </div>
            <ErrorNote>{saveError}</ErrorNote>
            <Panel flush>
                {data.employees.length === 0 && <Empty>{text.team.empty}</Empty>}
                <ul className="divide-y divide-line">
                    {data.employees.map(employee => {
                        const shifts = data.shifts.filter(shift => shift.employee_id === employee.id)
                        const open = shifts.find(shift => !shift.clock_out)
                        return (
                            <li key={employee.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
                                <div className="min-w-0">
                                    <p className="flex flex-wrap items-center gap-2">
                                        <button type="button" onClick={() => setEditedEmployee(employee)} className="font-medium hover:underline">
                                            <bdi>{employee.full_name}</bdi>
                                        </button>
                                        <Badge tone={open ? 'ok' : 'neutral'}>{open ? text.team.working : text.team.absent}</Badge>
                                    </p>
                                    <p className="text-xs text-muted">{employee.role}</p>
                                    <div className="mt-1 flex flex-wrap gap-x-4">
                                        {shifts.map(shift => (
                                            <button
                                                key={shift.id}
                                                type="button"
                                                onClick={() => setEditedShift({ employee, shift })}
                                                className="min-h-9 text-sm tabular-nums underline decoration-line underline-offset-4 hover:decoration-ink"
                                            >
                                                {text.team.in} {time(shift.clock_in)}
                                                {shift.clock_out && `, ${text.team.out} ${time(shift.clock_out)}`}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button small look="quiet" onClick={() => setEditedShift({ employee })}>
                                        {text.team.addShift}
                                    </Button>
                                    {(day === today || open) && (
                                        <Button small look={open ? 'plain' : 'primary'} disabled={busy} onClick={() => clock(employee, open)}>
                                            {open ? text.team.clockOut : text.team.clockIn}
                                        </Button>
                                    )}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </Panel>
            {editedEmployee && (
                <EmployeeDialog
                    employee={editedEmployee === 'new' ? undefined : editedEmployee}
                    onClose={() => setEditedEmployee(null)}
                    onSaved={reload}
                />
            )}
            {editedShift && <ShiftDialog day={day} {...editedShift} onClose={() => setEditedShift(null)} onSaved={reload} />}
        </>
    )
}
