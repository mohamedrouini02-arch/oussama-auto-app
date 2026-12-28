'use client'

import { Badge, buttonClass, ErrorNote, FilterSelect, LoadState, Panel } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { fetchAccounts, ROLES, setAccountRole } from '@/lib/team'

const LOGINS_URL = 'https://supabase.com/dashboard/project/lfvjgeeeozvamomgpsjc/auth/users'

export default function AccessPanel() {
    const { text, formatDate } = useText()
    const { userId } = usePermissions()
    const { busy, error: saveError, run } = useAction()
    const { data: accounts, loading, error, reload } = useAsyncData(fetchAccounts)

    if (!accounts) return <LoadState loading={loading} error={error} onRetry={reload} />

    const changeRole = (id: string, role: string) =>
        run(async () => {
            await setAccountRole(id, role)
            await reload()
        })

    return (
        <Panel title={text.team.access} flush>
            <ul className="divide-y divide-line">
                {accounts.map(account => {
                    const isSelf = account.id === userId
                    const roles = ROLES.some(role => role === account.role) ? ROLES : [account.role, ...ROLES]
                    return (
                        <li key={account.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
                            <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-2 font-medium break-all">
                                    <bdi>{account.email}</bdi>
                                    {isSelf && <Badge>{text.team.you}</Badge>}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">{text.team.roleHint[account.role]}</p>
                                <p className="mt-0.5 text-xs text-muted">
                                    {text.team.lastSignIn}: {formatDate(account.last_sign_in_at) || text.team.never}
                                </p>
                            </div>
                            {/* Removing your own admin role would lock everybody out of this page. */}
                            <div className="w-full sm:w-40">
                                <FilterSelect
                                    label={text.team.role}
                                    value={account.role}
                                    disabled={busy || isSelf}
                                    onChange={event => changeRole(account.id, event.target.value)}
                                >
                                    {roles.map(role => (
                                        <option key={role} value={role}>
                                            {text.team.roles[role] ?? role}
                                        </option>
                                    ))}
                                </FilterSelect>
                            </div>
                        </li>
                    )
                })}
            </ul>
            <div className="space-y-3 border-t border-line p-4 sm:px-5">
                <ErrorNote>{saveError}</ErrorNote>
                <p className="text-sm text-muted">{text.team.howToAdd}</p>
                <a href={LOGINS_URL} target="_blank" rel="noopener noreferrer" className={buttonClass('plain', true)}>
                    {text.team.openLogins}
                </a>
            </div>
        </Panel>
    )
}
