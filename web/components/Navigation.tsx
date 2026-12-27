'use client'

import { buttonClass, Dialog } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { supabase } from '@/lib/supabase'
import { clsx } from 'clsx'
import {
    CalendarCheck,
    Car,
    Ellipsis,
    FileText,
    Globe,
    Inbox,
    KeyRound,
    LogOut,
    LucideIcon,
    Phone,
    Settings,
    Ship,
    Users,
    Wallet,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

type NavKey = 'today' | 'leads' | 'sales' | 'stock' | 'shipments' | 'messages' | 'money' | 'forms' | 'website' | 'team' | 'settings'

interface NavItem {
    key: NavKey
    href: string
    icon: LucideIcon
    adminOnly?: boolean
}

const DAILY: NavItem[] = [
    { key: 'today', href: '/', icon: CalendarCheck },
    { key: 'leads', href: '/orders', icon: Phone },
    { key: 'sales', href: '/sales', icon: KeyRound, adminOnly: true },
    { key: 'stock', href: '/inventory', icon: Car },
    { key: 'shipments', href: '/shipments', icon: Ship, adminOnly: true },
    { key: 'messages', href: '/messages', icon: Inbox },
]

const OFFICE: NavItem[] = [
    { key: 'money', href: '/finance', icon: Wallet, adminOnly: true },
    { key: 'forms', href: '/shipping', icon: FileText },
    { key: 'website', href: '/website', icon: Globe, adminOnly: true },
    { key: 'team', href: '/attendance', icon: Users, adminOnly: true },
    { key: 'settings', href: '/settings', icon: Settings },
]

const TABS: NavKey[] = ['today', 'leads', 'sales', 'stock']

export type NavCounts = Partial<Record<NavKey, number>>

interface NavigationProps {
    hasAccess: boolean
    isAdmin: boolean
    counts: NavCounts
}

const isActive = (href: string, pathname: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

const Count = ({ value }: { value?: number }) =>
    value ? (
        <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[#17191c] tabular-nums">
            {value > 99 ? '99+' : value}
        </span>
    ) : null

export default function Navigation({ hasAccess, isAdmin, counts }: NavigationProps) {
    const { text } = useText()
    const pathname = usePathname()
    const [menuOpen, setMenuOpen] = useState(false)

    const allowed = (items: NavItem[]) => items.filter(item => hasAccess && (isAdmin || !item.adminOnly))
    const daily = allowed(DAILY)
    const office = allowed(OFFICE)
    const tabs = daily.filter(item => TABS.includes(item.key))
    const others = [...daily.filter(item => !TABS.includes(item.key)), ...office]

    const signOut = () => supabase.auth.signOut()

    const sideLink = (item: NavItem) => {
        const active = isActive(item.href, pathname)
        return (
            <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                    'flex min-h-10 items-center gap-3 rounded-md px-3 font-display text-sm transition-colors',
                    active ? 'bg-white/10 font-medium text-white' : 'text-[#a3a9ae] hover:bg-white/5 hover:text-white'
                )}
            >
                <item.icon className={clsx('h-[18px] w-[18px]', active && 'text-brand')} aria-hidden />
                <span className="flex-1">{text.nav[item.key]}</span>
                <Count value={counts[item.key]} />
            </Link>
        )
    }

    return (
        <>
            <aside className="fixed inset-y-0 start-0 z-30 hidden w-60 flex-col overflow-y-auto bg-asphalt px-3 pb-4 lg:flex print:hidden">
                <Link href="/" className="mb-2 block h-20 overflow-hidden" aria-label="Oussama Auto">
                    <Image src="/logo-wide.png" alt="Oussama Auto" width={300} height={100} className="mx-auto h-full w-auto object-contain" unoptimized priority />
                </Link>
                <nav className="flex flex-1 flex-col gap-0.5">
                    <p className="px-3 pt-2 pb-1 text-xs text-[#8b9196]">{text.nav.daily}</p>
                    {daily.map(sideLink)}
                    <p className="px-3 pt-5 pb-1 text-xs text-[#8b9196]">{text.nav.office}</p>
                    {office.map(sideLink)}
                </nav>
                <button
                    type="button"
                    onClick={signOut}
                    className="mt-4 flex min-h-10 items-center gap-3 rounded-md px-3 font-display text-sm text-[#a3a9ae] hover:bg-white/5 hover:text-white"
                >
                    <LogOut className="h-[18px] w-[18px] rtl:rotate-180" aria-hidden />
                    {text.nav.signOut}
                </button>
            </aside>

            <header className="flex h-14 items-center justify-center bg-asphalt lg:hidden print:hidden">
                <Image src="/logo-wide.png" alt="Oussama Auto" width={300} height={100} className="h-12 w-auto object-contain" unoptimized priority />
            </header>

            <nav
                className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/10 bg-asphalt pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
                aria-label={text.nav.daily}
            >
                {tabs.map(item => {
                    const active = isActive(item.href, pathname)
                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            className={clsx('relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px]', active ? 'text-white' : 'text-[#a3a9ae]')}
                        >
                            <item.icon className={clsx('h-5 w-5', active && 'text-brand')} aria-hidden />
                            <span className="max-w-full truncate">{text.nav[item.key]}</span>
                            <span className="absolute top-1.5 start-1/2 ms-2">
                                <Count value={counts[item.key]} />
                            </span>
                        </Link>
                    )
                })}
                <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    className={clsx(
                        'relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px]',
                        others.some(item => isActive(item.href, pathname)) ? 'text-white' : 'text-[#a3a9ae]'
                    )}
                >
                    <Ellipsis className="h-5 w-5" aria-hidden />
                    {text.nav.more}
                    {!!counts.messages && <span className="absolute top-2 start-1/2 ms-2.5 h-2 w-2 rounded-[2px] bg-brand" />}
                </button>
            </nav>

            {menuOpen && (
                <Dialog
                    title={text.nav.more}
                    onClose={() => setMenuOpen(false)}
                    footer={
                        <button type="button" onClick={signOut} className={buttonClass('plain')}>
                            <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden />
                            {text.nav.signOut}
                        </button>
                    }
                >
                    <nav className="grid grid-cols-2 gap-2">
                        {others.map(item => (
                            <Link
                                key={item.key}
                                href={item.href}
                                onClick={() => setMenuOpen(false)}
                                className="flex min-h-14 items-center gap-3 rounded-md border border-line px-3 font-display text-sm hover:bg-raised"
                            >
                                <item.icon className="h-5 w-5 text-muted" aria-hidden />
                                <span className="min-w-0 flex-1">{text.nav[item.key]}</span>
                                <Count value={counts[item.key]} />
                            </Link>
                        ))}
                    </nav>
                </Dialog>
            )}
        </>
    )
}
