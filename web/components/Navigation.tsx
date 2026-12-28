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
import { useLayoutEffect, useRef, useState } from 'react'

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
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1.5 text-[11px] leading-none font-semibold text-night tabular-nums">
            {value > 99 ? '99+' : value}
        </span>
    ) : null

const TAB = 'relative flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition-colors duration-200'

export default function Navigation({ hasAccess, isAdmin, counts }: NavigationProps) {
    const { text } = useText()
    const pathname = usePathname()
    const [menuOpen, setMenuOpen] = useState(false)

    const allowed = (items: NavItem[]) => items.filter(item => hasAccess && (isAdmin || !item.adminOnly))
    const daily = allowed(DAILY)
    const office = allowed(OFFICE)
    const tabs = daily.filter(item => TABS.includes(item.key))
    const others = [...daily.filter(item => !TABS.includes(item.key)), ...office]

    // The highlight glides from the old page to the new one.
    const side = useRef<HTMLElement>(null)
    const [highlight, setHighlight] = useState<{ top: number; height: number } | null>(null)
    useLayoutEffect(() => {
        const link = side.current?.querySelector<HTMLElement>('[aria-current=page]')
        setHighlight(link ? { top: link.offsetTop, height: link.offsetHeight } : null)
    }, [pathname, daily.length, office.length, text])
    const activeTab = tabs.findIndex(item => isActive(item.href, pathname))
    const tabPosition = activeTab === -1 ? tabs.length : activeTab

    const signOut = () => supabase.auth.signOut()

    const sideLink = (item: NavItem) => {
        const active = isActive(item.href, pathname)
        return (
            <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                    'relative flex min-h-11 items-center gap-3 rounded-full px-4 text-sm transition-colors duration-200',
                    active ? 'font-semibold text-night' : 'text-white/65 hover:text-white'
                )}
            >
                <item.icon className="h-[18px] w-[18px]" aria-hidden />
                <span className="flex-1">{text.nav[item.key]}</span>
                <Count value={counts[item.key]} />
            </Link>
        )
    }

    return (
        <>
            <aside className="fixed inset-y-3 start-3 z-30 hidden w-60 flex-col overflow-y-auto rounded-lg bg-menu px-3 pb-3 lg:flex print:hidden">
                <Link href="/" className="mb-1 block h-20 shrink-0 overflow-hidden" aria-label="Oussama Auto">
                    <Image src="/logo-wide.png" alt="Oussama Auto" width={300} height={100} className="mx-auto h-full w-auto object-contain" unoptimized priority />
                </Link>
                <nav ref={side} className="relative flex flex-1 flex-col">
                    {highlight && (
                        <span
                            aria-hidden
                            className="absolute inset-x-0 top-0 rounded-full bg-brand transition-transform duration-300 ease-glide"
                            style={{ height: highlight.height, transform: `translateY(${highlight.top}px)` }}
                        />
                    )}
                    {daily.map(sideLink)}
                    <span aria-hidden className="mx-4 my-3 h-px shrink-0 bg-white/10" />
                    {office.map(sideLink)}
                </nav>
                <button
                    type="button"
                    onClick={signOut}
                    className="mt-3 flex min-h-11 items-center gap-3 rounded-full px-4 text-sm text-white/65 transition-colors hover:text-white"
                >
                    <LogOut className="h-[18px] w-[18px] rtl:rotate-180" aria-hidden />
                    {text.nav.signOut}
                </button>
            </aside>

            <nav
                className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex rounded-full bg-night/85 p-1.5 shadow-lift backdrop-blur-xl lg:hidden print:hidden"
                aria-label={text.nav.daily}
            >
                <span className="absolute inset-1.5" aria-hidden>
                    <span
                        className="block h-full rounded-full bg-brand transition-[margin] duration-300 ease-glide"
                        style={{ width: `${100 / (tabs.length + 1)}%`, marginInlineStart: `${(100 / (tabs.length + 1)) * tabPosition}%` }}
                    />
                </span>
                {tabs.map((item, index) => (
                    <Link
                        key={item.key}
                        href={item.href}
                        aria-current={index === activeTab ? 'page' : undefined}
                        className={clsx(TAB, index === activeTab ? 'font-semibold text-night' : 'text-white/75')}
                    >
                        <item.icon className="h-5 w-5" aria-hidden />
                        <span className="max-w-full truncate">{text.nav[item.key]}</span>
                        <span className="absolute top-0.5 start-1/2 ms-1.5">
                            <Count value={counts[item.key]} />
                        </span>
                    </Link>
                ))}
                <button type="button" onClick={() => setMenuOpen(true)} className={clsx(TAB, activeTab === -1 ? 'font-semibold text-night' : 'text-white/75')}>
                    <Ellipsis className="h-5 w-5" aria-hidden />
                    {text.nav.more}
                    {!!counts.messages && <span className="absolute top-1.5 start-1/2 ms-2.5 h-2 w-2 rounded-full bg-sun" />}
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
                                className="flex min-h-14 items-center gap-3 rounded-md bg-field px-4 text-sm hover:bg-raised"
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
