import { carCut } from '@/lib/car-cut'
import { clsx } from 'clsx'
import { Car } from 'lucide-react'

/** Puts a cut-out car on the ground. */
export const GroundShadow = () => (
    <span aria-hidden className="absolute inset-x-0 bottom-0 h-[26%] bg-radial-[closest-side] from-night/55 to-transparent" />
)

/** A small picture of the model for list rows. */
export function CarThumb({ model, className }: { model: string | null | undefined; className?: string }) {
    const src = carCut(model)
    return (
        <span className={clsx('grid h-11 w-18 shrink-0 place-items-center', className)}>
            {src ? <img src={src} alt="" className="max-h-full max-w-full object-contain" /> : <Car className="h-6 w-6 opacity-50" aria-hidden />}
        </span>
    )
}
