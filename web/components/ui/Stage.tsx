import { SaleStage } from '@/lib/sales'
import { clsx } from 'clsx'
import { ReactNode } from 'react'

export type StageColor = 'brand' | 'dawn' | 'sun' | 'ice' | 'sea' | 'surface'

const COLORS: Record<StageColor, string> = {
    brand: 'bg-brand text-night',
    dawn: 'bg-dawn text-night',
    sun: 'bg-sun text-night',
    ice: 'bg-ice text-night',
    sea: 'bg-sea text-white',
    surface: 'bg-surface text-ink',
}

/** One colour for each part of the trip, the same on every screen. */
export const STAGE_COLOR: Record<SaleStage | 'preparing', StageColor> = {
    preparing: 'ice',
    confirmed: 'dawn',
    reserved: 'sun',
    bought: 'ice',
    shipped: 'sea',
    customs: 'sea',
    ready: 'brand',
    delivered: 'brand',
    cancelled: 'surface',
}

interface StageProps {
    color: StageColor
    className?: string
    /** Position on the page: later areas arrive slightly later. */
    order?: number
    children: ReactNode
}

/** A full area of colour that carries one subject. */
export const Stage = ({ color, className, order = 0, children }: StageProps) => (
    <section
        className={clsx('@container relative isolate animate-rise overflow-hidden rounded-lg transition-colors duration-300', COLORS[color], className)}
        style={{ animationDelay: `${order * 40}ms` }}
    >
        {children}
    </section>
)
