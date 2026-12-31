'use client'

import { useBack } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { clsx } from 'clsx'
import { ArrowLeft, Search, X } from 'lucide-react'
import Link from 'next/link'
import { ComponentProps, ReactNode, useEffect, useId, useRef } from 'react'

// Buttons -----------------------------------------------------------

type ButtonLook = 'primary' | 'ink' | 'plain' | 'quiet' | 'whatsapp' | 'danger'

const BUTTON_LOOKS: Record<ButtonLook, string> = {
    primary: 'bg-brand text-night hover:bg-[#ff7633]',
    ink: 'bg-night text-white hover:bg-[#2a3136]',
    plain: 'bg-pill text-ink hover:bg-raised',
    quiet: 'text-ink hover:bg-raised',
    whatsapp: 'bg-[#0f6b3a] text-white hover:bg-[#0b5830]',
    danger: 'bg-danger-tint text-danger hover:brightness-95',
}

export const buttonClass = (look: ButtonLook = 'plain', small = false) =>
    clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition duration-200 ease-glide enabled:active:scale-[0.97]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        small ? 'min-h-10 px-4 text-sm' : 'min-h-12 px-5 text-sm',
        BUTTON_LOOKS[look]
    )

interface ButtonStyleProps {
    look?: ButtonLook
    small?: boolean
}

export const Button = ({ look, small, className, type = 'button', ...props }: ComponentProps<'button'> & ButtonStyleProps) => (
    <button type={type} className={clsx(buttonClass(look, small), className)} {...props} />
)

export const ButtonLink = ({ look, small, className, ...props }: ComponentProps<typeof Link> & ButtonStyleProps) => (
    <Link className={clsx(buttonClass(look, small), className)} {...props} />
)

interface BackLinkProps extends Omit<ComponentProps<typeof Link>, 'href'> {
    /** Where to go when this page was opened directly. */
    parent: string
}

/** Returns to the page the user came from. */
export function BackLink({ parent, ...props }: BackLinkProps) {
    const goBack = useBack()
    return (
        <Link
            href={parent}
            onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey) return
                event.preventDefault()
                goBack(parent)
            }}
            {...props}
        />
    )
}

// Layout ------------------------------------------------------------

interface PageProps {
    /** Left out where the page opens with its own headline. */
    title?: ReactNode
    subtitle?: ReactNode
    /** Shows Back. The value is where it goes when this page was opened directly. */
    back?: string
    actions?: ReactNode
    children: ReactNode
    narrow?: boolean
}

export function Page({ title, subtitle, back, actions, children, narrow }: PageProps) {
    const { text } = useText()
    return (
        <div className={clsx('mx-auto w-full px-4 pt-6 pb-32 sm:px-6 lg:px-8 lg:pt-9 lg:pb-12', narrow ? 'max-w-3xl' : 'max-w-7xl')}>
            {back && (
                <BackLink parent={back} className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-ink">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
                    {text.common.back}
                </BackLink>
            )}
            {title && (
                <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                    <div className="min-w-0">
                        <h1 className="text-3xl font-bold tracking-tight sm:text-[2.75rem] sm:leading-[1.1]">{title}</h1>
                        {subtitle && <div className="mt-1.5 text-sm text-muted">{subtitle}</div>}
                    </div>
                    {actions && <div className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">{actions}</div>}
                </div>
            )}
            {children}
        </div>
    )
}

interface PanelProps {
    title?: ReactNode
    aside?: ReactNode
    children: ReactNode
    className?: string
    flush?: boolean
}

export const Panel = ({ title, aside, children, className, flush }: PanelProps) => (
    <section className={clsx('on-surface overflow-hidden rounded-lg bg-surface', className)}>
        {title && (
            <div className="flex min-h-12 items-center justify-between gap-3 px-5 pt-5 pb-1 sm:px-6">
                <h2 className="text-lg font-semibold">{title}</h2>
                {aside}
            </div>
        )}
        <div className={flush ? undefined : 'px-5 pt-4 pb-6 sm:px-6'}>{children}</div>
    </section>
)

export const Empty = ({ children }: { children: ReactNode }) => (
    <p className="px-4 py-8 text-center text-sm text-muted">{children}</p>
)

export const ErrorNote = ({ children }: { children: ReactNode }) =>
    children ? (
        <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">
            {children}
        </p>
    ) : null

interface LoadStateProps {
    loading: boolean
    error: string | null
    onRetry: () => void
}

/** Shown in place of a page's content until its data is there. */
export function LoadState({ loading, error, onRetry }: LoadStateProps) {
    const { text } = useText()
    if (loading) {
        return (
            <div className="space-y-3" aria-busy="true">
                {[0, 1, 2].map(row => (
                    <div key={row} className="h-36 animate-pulse rounded-lg bg-raised" />
                ))}
            </div>
        )
    }
    return (
        <Panel>
            <p className="mb-1 font-medium">{error ? text.common.loadFailed : text.common.notFound}</p>
            {error && (
                <>
                    <p className="mb-4 text-sm text-muted">{error}</p>
                    <Button onClick={onRetry}>{text.common.retry}</Button>
                </>
            )}
        </Panel>
    )
}

export const Fact = ({ label, children }: { label: ReactNode; children: ReactNode }) => {
    const { text } = useText()
    return (
        <div className="min-w-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-0.5 text-sm break-words">{children || <span className="text-muted">{text.common.notSet}</span>}</dd>
        </div>
    )
}

// Small pieces ------------------------------------------------------

type Tone = 'neutral' | 'brand' | 'ok' | 'warn' | 'danger'

const TONES: Record<Tone, string> = {
    neutral: 'bg-raised text-ink',
    brand: 'bg-brand-tint text-brand-text',
    ok: 'bg-ok-tint text-ok',
    warn: 'bg-warn-tint text-warn',
    danger: 'bg-danger-tint text-danger',
}

export const Badge = ({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) => (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap', TONES[tone])}>
        {children}
    </span>
)

export const formatNumber = (value: number) => Math.round(value).toLocaleString('en-US')

interface MoneyProps {
    amount: number
    className?: string
    millions?: boolean
}

/** Exact dinars, with the millions of centimes people say out loud beside it. */
export function Money({ amount, className, millions = false }: MoneyProps) {
    const { text } = useText()
    return (
        <span className={clsx('whitespace-nowrap tabular-nums', className)}>
            <bdi>{formatNumber(amount)} DA</bdi>
            {millions && amount !== 0 && (
                <span className="ms-2 text-xs font-normal text-muted">
                    <bdi>{(amount / 10_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}</bdi> {text.common.million}
                </span>
            )}
        </span>
    )
}

// Forms -------------------------------------------------------------

const CONTROL =
    'w-full min-h-12 rounded-md px-4 py-2.5 text-base sm:text-sm text-ink placeholder:text-muted transition-shadow focus:outline-none focus:ring-2 focus:ring-brand'

interface FieldProps {
    label: ReactNode
    hint?: ReactNode
    className?: string
}

const FieldShell = ({ label, hint, className, id, children }: FieldProps & { id: string; children: ReactNode }) => (
    <div className={className}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
            {label}
        </label>
        {children}
        {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
)

export function Input({ label, hint, className, ...props }: FieldProps & Omit<ComponentProps<'input'>, 'className'>) {
    const id = useId()
    return (
        <FieldShell label={props.required ? <>{label} *</> : label} hint={hint} className={className} id={id}>
            <input id={id} className={clsx(CONTROL, 'bg-field')} {...props} />
        </FieldShell>
    )
}

interface SuggestInputProps extends FieldProps, Omit<ComponentProps<'input'>, 'className'> {
    options: readonly string[]
}

/** A text field that suggests known values but accepts any other. */
export function SuggestInput({ options, ...props }: SuggestInputProps) {
    const listId = useId()
    return (
        <>
            <Input list={listId} autoComplete="off" {...props} />
            <datalist id={listId}>
                {options.map(option => (
                    <option key={option} value={option} />
                ))}
            </datalist>
        </>
    )
}

export function Textarea({ label, hint, className, ...props }: FieldProps & Omit<ComponentProps<'textarea'>, 'className'>) {
    const id = useId()
    return (
        <FieldShell label={label} hint={hint} className={className} id={id}>
            <textarea id={id} className={clsx(CONTROL, 'bg-field')} rows={3} {...props} />
        </FieldShell>
    )
}

export function Select({ label, hint, className, children, ...props }: FieldProps & Omit<ComponentProps<'select'>, 'className'>) {
    const id = useId()
    return (
        <FieldShell label={label} hint={hint} className={className} id={id}>
            <select id={id} className={clsx(CONTROL, 'bg-field')} {...props}>
                {children}
            </select>
        </FieldShell>
    )
}

export const FilterSelect = ({ label, ...props }: { label: string } & Omit<ComponentProps<'select'>, 'className'>) => (
    <select aria-label={label} className={clsx(CONTROL, 'bg-pill sm:w-auto')} {...props} />
)

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const { text } = useText()
    return (
        <div className="relative min-w-0 flex-1 sm:min-w-64">
            <Search className="pointer-events-none absolute inset-y-0 start-4 my-auto h-4 w-4 text-muted" aria-hidden />
            <input
                type="search"
                value={value}
                onChange={event => onChange(event.target.value)}
                placeholder={text.common.search}
                aria-label={text.common.search}
                className={clsx(CONTROL, 'bg-pill ps-11')}
            />
        </div>
    )
}

interface TabOption<T extends string> {
    value: T
    label: ReactNode
    count?: number
}

interface TabsProps<T extends string> {
    options: TabOption<T>[]
    value: T
    onChange: (value: T) => void
    label: string
}

export const Tabs = <T extends string>({ options, value, onChange, label }: TabsProps<T>) => (
    <div role="group" aria-label={label} className="scrollbar-hide -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {options.map(option => (
            <button
                key={option.value}
                type="button"
                aria-pressed={option.value === value}
                onClick={() => onChange(option.value)}
                className={clsx(
                    'min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition duration-200 ease-glide active:scale-[0.97]',
                    option.value === value ? 'bg-ink text-page' : 'text-muted hover:bg-raised hover:text-ink'
                )}
            >
                {option.label}
                {option.count !== undefined && <span className="ms-2 tabular-nums opacity-70">{option.count}</span>}
            </button>
        ))}
    </div>
)

// Dialog ------------------------------------------------------------

interface DialogProps {
    title: string
    onClose: () => void
    children: ReactNode
    footer?: ReactNode
}

/** Mount it to open it. The browser handles focus, Escape and the page behind. */
export function Dialog({ title, onClose, children, footer }: DialogProps) {
    const { text } = useText()
    const ref = useRef<HTMLDialogElement>(null)
    const titleId = useId()

    useEffect(() => {
        const dialog = ref.current
        dialog?.showModal()
        return () => dialog?.close()
    }, [])

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={event => {
                event.preventDefault()
                onClose()
            }}
            onClick={event => event.target === ref.current && onClose()}
            className="on-surface m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-lg bg-surface text-ink shadow-lift backdrop:bg-night/50 sm:m-auto sm:max-w-xl sm:rounded-lg"
        >
            <div className="flex max-h-[92dvh] flex-col">
                <div className="flex items-center justify-between gap-4 ps-6 pe-3 pt-4 pb-1">
                    <h2 id={titleId} className="text-xl font-semibold">
                        {title}
                    </h2>
                    <button type="button" onClick={onClose} aria-label={text.common.close} className="grid h-11 w-11 place-items-center rounded-full bg-field hover:bg-raised">
                        <X className="h-5 w-5" aria-hidden />
                    </button>
                </div>
                <div className="overflow-y-auto px-6 py-4">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 px-6 pt-2 pb-6">{footer}</div>}
            </div>
        </dialog>
    )
}
