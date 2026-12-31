'use client'

import AccessPanel from '@/components/team/AccessPanel'
import AttendancePanel from '@/components/team/AttendancePanel'
import MonthPanel from '@/components/team/MonthPanel'
import { Page, Tabs } from '@/components/ui'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'

type View = 'access' | 'attendance' | 'month'

export default function TeamPage() {
    const { text } = useText()
    const [view, setView] = useKept<View>('team.view', 'access')

    return (
        <Page title={text.team.title} subtitle={text.team.subtitle} narrow>
            <div className="space-y-3">
                <Tabs
                    label={text.team.title}
                    value={view}
                    onChange={setView}
                    options={[
                        { value: 'access', label: text.team.access },
                        { value: 'attendance', label: text.team.attendance },
                        { value: 'month', label: text.team.month },
                    ]}
                />
                {view === 'access' && <AccessPanel />}
                {view === 'attendance' && <AttendancePanel />}
                {view === 'month' && <MonthPanel />}
            </div>
        </Page>
    )
}
