'use client'

import { Empty, Input, LoadState, Panel } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { fetchEmployees, fetchShifts, summarizeShifts } from '@/lib/team'
import { addMonths, format, parseISO } from 'date-fns'

export default function MonthPanel() {
    const { text } = useText()
    const [month, setMonth] = useKept('team.month', format(new Date(), 'yyyy-MM'))
    const { data, loading, error, reload } = useAsyncData(async () => {
        const from = parseISO(`${month}-01`)
        const [employees, shifts] = await Promise.all([fetchEmployees(), fetchShifts(from, addMonths(from, 1))])
        return employees
            .map(employee => ({ employee, ...summarizeShifts(shifts.filter(shift => shift.employee_id === employee.id)) }))
            .filter(row => row.days > 0)
    }, [month])

    if (!data) return <LoadState loading={loading} error={error} onRetry={reload} />

    return (
        <>
            <div className="max-w-60">
                <Input label={text.team.month} type="month" required value={month} onChange={event => event.target.value && setMonth(event.target.value)} />
            </div>
            <Panel flush>
                {data.length === 0 ? (
                    <Empty>{text.team.noHours}</Empty>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="border-b border-line text-xs text-muted">
                            <tr>
                                <th className="px-5 py-3 text-start font-medium sm:px-6">{text.team.person}</th>
                                <th className="px-4 py-3 text-end font-medium">{text.team.days}</th>
                                <th className="px-5 py-3 text-end font-medium sm:px-6">{text.team.hours}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line tabular-nums">
                            {data.map(({ employee, days, hours }) => (
                                <tr key={employee.id}>
                                    <td className="px-5 py-3 font-medium sm:px-6">
                                        <bdi>{employee.full_name}</bdi>
                                    </td>
                                    <td className="px-4 py-3 text-end">{days}</td>
                                    <td className="px-5 py-3 text-end sm:px-6">{hours.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Panel>
        </>
    )
}
