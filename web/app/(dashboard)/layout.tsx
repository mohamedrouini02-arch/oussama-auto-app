'use client'

import Navigation, { NavCounts } from '@/components/Navigation'
import { Page, Panel } from '@/components/ui'
import { usePermissions } from '@/hooks/usePermissions'
import { useScrollRestore } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { fetchDueLeadCount, fetchUnreadMessageCount } from '@/lib/workflow-api'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

/** Pages about money, the website or the team, which only admins may open. */
const ADMIN_PAGES = ['/sales', '/shipments', '/finance', '/website', '/attendance']

function ScrollRestore() {
    useScrollRestore()
    return null
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { text } = useText()
    const pathname = usePathname()
    const { role, isAdmin, loading, userId } = usePermissions()
    const [counts, setCounts] = useState<NavCounts>({})
    const hasAccess = role === 'admin' || role === 'manager' || role === 'staff'

    useEffect(() => {
        if (!hasAccess) return
        const refresh = () =>
            Promise.all([fetchDueLeadCount(), fetchUnreadMessageCount()])
                .then(([leads, messages]) => setCounts({ leads, messages }))
                .catch(error => console.error('Could not load the counters:', error))
        refresh()
        window.addEventListener('focus', refresh)
        return () => window.removeEventListener('focus', refresh)
    }, [pathname, hasAccess])

    // Signed-out visitors are on their way to the login page.
    if (loading || !userId) return <div className="min-h-screen bg-page" aria-busy="true" />

    const canOpen = hasAccess && (isAdmin || !ADMIN_PAGES.some(page => pathname.startsWith(page)))

    return (
        <div className="min-h-screen bg-page print:min-h-0">
            <Suspense>
                <ScrollRestore />
            </Suspense>
            <Navigation hasAccess={hasAccess} isAdmin={isAdmin} counts={counts} />
            <main key={pathname} className="animate-rise lg:ps-63 print:m-0 print:w-full print:p-0">
                {canOpen ? (
                    children
                ) : (
                    <Page title="Oussama Auto" narrow>
                        <Panel>{text.common.noAccess}</Panel>
                    </Page>
                )}
            </main>
        </div>
    )
}
