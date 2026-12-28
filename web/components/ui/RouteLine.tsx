'use client'

import { useText } from '@/hooks/useText'
import { SALE_STAGES, SaleStage } from '@/lib/sales'
import { clsx } from 'clsx'

const stageIndex = (stage: SaleStage | 'preparing') => SALE_STAGES.indexOf(stage as (typeof SALE_STAGES)[number])

/** The trip from Korea to Algeria, small enough for a list row. */
export function RouteMark({ stage }: { stage: SaleStage | 'preparing' }) {
    const { text } = useText()
    const reached = stageIndex(stage)
    return (
        <div className="min-w-32">
            <p className={clsx('mb-1.5 text-xs font-medium', stage === 'cancelled' && 'text-danger')}>{text.stage[stage]}</p>
            {stage !== 'cancelled' && (
                <div className="flex gap-1" aria-hidden>
                    {SALE_STAGES.map((stop, index) => (
                        <span key={stop} className={clsx('h-1.5 flex-1 rounded-full', index <= reached ? 'bg-brand' : 'bg-current opacity-15')} />
                    ))}
                </div>
            )}
        </div>
    )
}

interface RouteLineProps {
    stage: SaleStage | 'preparing'
    onSelect: (stage: SaleStage) => void
    disabled?: boolean
    /** Stops that can be chosen; a shipment starts at sea. */
    from?: SaleStage
}

/** The same trip at full width, where each stop is a button. It takes the text colour of the area it stands on. */
export function RouteLine({ stage, onSelect, disabled, from = 'confirmed' }: RouteLineProps) {
    const { text } = useText()
    const stops = SALE_STAGES.slice(stageIndex(from))
    const reached = stageIndex(stage) - (SALE_STAGES.length - stops.length)
    const share = 100 / stops.length

    return (
        <div className="relative">
            <span aria-hidden className="absolute top-5 h-1 rounded-full bg-current opacity-20" style={{ insetInline: `${share / 2}%` }} />
            <span
                aria-hidden
                className="absolute top-5 h-1 rounded-full bg-current transition-[width] duration-300 ease-glide"
                style={{ insetInlineStart: `${share / 2}%`, width: `${share * Math.max(0, reached)}%` }}
            />
            <ol className="relative flex">
                {stops.map((stop, index) => {
                    const isCurrent = index === reached
                    return (
                        <li key={stop} className="min-w-0 flex-1">
                            <button
                                type="button"
                                disabled={disabled || isCurrent}
                                aria-current={isCurrent ? 'step' : undefined}
                                onClick={() => onSelect(stop)}
                                className="group flex w-full flex-col items-center gap-1 rounded-md pb-1 disabled:cursor-default"
                            >
                                <span className="grid h-11 place-items-center">
                                    <span
                                        className={clsx(
                                            'block rounded-full transition-transform duration-200 ease-glide group-enabled:group-hover:scale-125',
                                            isCurrent ? 'h-7 w-7 border-[7px] border-current bg-brand' : 'h-4 w-4',
                                            !isCurrent && (index < reached ? 'bg-current' : 'bg-current opacity-35')
                                        )}
                                    />
                                </span>
                                <span className={clsx('px-0.5 text-center text-[11px] leading-tight sm:text-sm', isCurrent ? 'font-semibold' : 'opacity-75')}>
                                    {text.stage[stop]}
                                </span>
                            </button>
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}
