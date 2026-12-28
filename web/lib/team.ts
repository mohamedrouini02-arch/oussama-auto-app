import { Database } from '@/lib/database.types'
import { db, unwrap } from '@/lib/workflow-api'

export type Employee = Database['public']['Tables']['employees']['Row']
export type Shift = Database['public']['Tables']['attendance_logs']['Row']

export const ROLES = ['admin', 'staff', 'pending'] as const

export interface TeamAccount {
    id: string
    email: string
    role: string
    last_sign_in_at: string | null
}

export const fetchAccounts = () => unwrap<TeamAccount[]>(db.rpc('team_accounts'))

export const setAccountRole = (id: string, role: string) =>
    unwrap<void>(db.from('profiles').update({ role, updated_at: new Date().toISOString() }).eq('id', id))

export const fetchEmployees = () => unwrap<Employee[]>(db.from('employees').select('*').order('full_name'))

export const saveEmployee = (fields: Pick<Employee, 'full_name' | 'role'>, id?: string) =>
    unwrap<void>(id ? db.from('employees').update(fields).eq('id', id) : db.from('employees').insert(fields))

export const deleteEmployee = (id: string) => unwrap<void>(db.from('employees').delete().eq('id', id))

export const fetchShifts = (from: Date, to: Date) =>
    unwrap<Shift[]>(
        db
            .from('attendance_logs')
            .select('*')
            .gte('clock_in', from.toISOString())
            .lt('clock_in', to.toISOString())
            .order('clock_in')
    )

interface ShiftTimes {
    clock_in: string
    clock_out: string | null
}

export function saveShift(employeeId: string, times: ShiftTimes, id?: string) {
    const fields = { ...times, status: times.clock_out ? 'completed' : 'present' }
    return unwrap<void>(
        id
            ? db.from('attendance_logs').update(fields).eq('id', id)
            : db.from('attendance_logs').insert({ ...fields, employee_id: employeeId })
    )
}

export const deleteShift = (id: string) => unwrap<void>(db.from('attendance_logs').delete().eq('id', id))

const HOUR = 60 * 60 * 1000

export function shiftHours(shift: Pick<Shift, 'clock_in' | 'clock_out'>) {
    if (!shift.clock_out) return 0
    return (new Date(shift.clock_out).getTime() - new Date(shift.clock_in).getTime()) / HOUR
}

/** Days are counted in local time, so an early morning shift stays on its own day. */
export function summarizeShifts(shifts: Shift[]) {
    return {
        days: new Set(shifts.map(shift => new Date(shift.clock_in).toDateString())).size,
        hours: shifts.reduce((total, shift) => total + shiftHours(shift), 0),
    }
}
