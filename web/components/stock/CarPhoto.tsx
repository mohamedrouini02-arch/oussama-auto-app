import { useText } from '@/hooks/useText'
import { StockCar } from '@/lib/leads'
import { stockCarName } from '@/lib/stock'
import { clsx } from 'clsx'

export default function CarPhoto({ car, className }: { car: StockCar; className?: string }) {
    const { text } = useText()
    const cover = car.photos_urls?.[0]
    return cover ? (
        <img src={cover} alt={stockCarName(car)} loading="lazy" className={clsx('bg-raised object-cover', className)} />
    ) : (
        <span className={clsx('grid place-items-center bg-raised text-xs text-muted', className)}>{text.stock.noPhoto}</span>
    )
}
