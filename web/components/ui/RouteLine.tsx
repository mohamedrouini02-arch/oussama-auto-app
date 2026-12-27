'use client'

import { useText } from '@/hooks/useText'
import { SALE_STAGES, SaleStage } from '@/lib/sales'
import { clsx } from 'clsx'
import { Fragment } from 'react'

const stageIndex = (stage: SaleStage | 'preparing') => SALE_STAGES.indexOf(stage as (typeof SALE_STAGES)[number])

const Stop = ({ reached, current }: { reached: boolean; current: boolean }) => (
    <span
        className={clsx(
            'block shrink-0 rounded-[2px]',
            current ? 'h-3 w-3' : 'h-2 w-2',
            reached ? 'bg-brand' : 'border border-muted/60 bg-surface'
        )}
    />
)

/** The trip from Korea to Algeria, small enough for a list row. */
export function RouteMark({ stage }: { stage: SaleStage | 'preparing' }) {
    const { text } = useText()
    const reached = stageIndex(stage)
    return (
        <div className="min-w-36">
            <p className={clsx('mb-1.5 text-xs font-medium', stage === 'cancelled' && 'text-danger')}>{text.stage[stage]}</p>
            {stage !== 'cancelled' && (
                <div className="flex items-center" aria-hidden>
                    {SALE_STAGES.map((stop, index) => (
                        <Fragment key={stop}>
                            {index > 0 && <span className={clsx('h-0.5 flex-1', index <= reached ? 'bg-brand' : 'bg-line')} />}
                            <Stop reached={index <= reached} current={index === reached} />
                        </Fragment>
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

/** The same trip at full width, where each stop is a button. */
export function RouteLine({ stage, onSelect, disabled, from = 'confirmed' }: RouteLineProps) {
    const { text } = useText()
    const reached = stageIndex(stage)
    const stops = SALE_STAGES.slice(stageIndex(from))
    const offset = SALE_STAGES.length - stops.length

    return (
        <div>
            <div className="mb-3 flex justify-between font-display text-xs font-medium text-muted">
                <span>{text.stage.korea}</span>
                <span>{text.stage.algeria}</span>
            </div>
            <ol className="grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
                {stops.map((stop, position) => {
                    const index = position + offset
                    const isCurrent = index === reached
                    return (
                        <li key={stop} className="relative">
                            {position > 0 && (
                                <span
                                    aria-hidden
                                    className={clsx('absolute top-[21px] end-1/2 h-0.5 w-full', index <= reached ? 'bg-brand' : 'bg-line')}
                                />
                            )}
                            <button
                                type="button"
                                disabled={disabled || isCurrent}
                                aria-current={isCurrent ? 'step' : undefined}
                                onClick={() => onSelect(stop)}
                                className="group relative z-10 flex w-full flex-col items-center gap-1 rounded-md pb-2 disabled:cursor-default"
                            >
                                <span className="grid h-11 place-items-center">
                                    <span
                                        className={clsx(
                                            'block rounded-[3px] transition-transform group-enabled:group-hover:scale-125',
                                            isCurrent ? 'h-5 w-5' : 'h-3.5 w-3.5',
                                            index <= reached ? 'bg-brand' : 'border-2 border-muted/60 bg-surface'
                                        )}
                                    />
                                </span>
                                <span className={clsx('px-0.5 text-center text-[11px] leading-tight sm:text-sm', isCurrent ? 'font-semibold' : 'text-muted')}>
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
