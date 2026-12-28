'use client'

import { useText } from '@/hooks/useText'
import { Shipment } from '@/lib/sales'
import { clsx } from 'clsx'
import { useEffect, useRef, useState } from 'react'

/** Incheon to Djen Djen on the map in public/route-land.svg. */
const ROUTE =
    'M916.4,103.0C915.0,107.0 912.3,118.1 908.1,126.8C904.0,135.6 898.0,142.9 891.6,155.5C885.1,168.1 879.6,184.8 869.5,202.4C859.4,220.1 842.2,242.3 830.9,261.6C819.7,280.9 812.3,301.3 802.0,318.2C791.6,335.2 776.5,354.3 768.9,363.3C761.3,372.3 762.8,374.0 756.5,372.2C750.1,370.5 740.4,358.7 731.0,352.9C721.5,347.2 721.6,339.3 699.9,337.7C678.2,336.1 634.0,346.5 600.7,343.2C567.3,340.0 532.3,326.6 500.0,318.2C467.7,309.8 431.1,296.3 406.9,292.9C382.8,289.6 365.8,298.0 355.2,297.9C344.7,297.8 348.7,297.7 343.5,292.2C338.3,286.8 331.2,276.4 324.2,265.2C317.2,254.0 308.6,238.0 301.5,225.0C294.3,212.0 286.7,197.1 281.5,187.1C276.2,177.1 271.9,171.1 269.7,165.1C267.6,159.2 274.8,156.2 268.4,151.5C261.9,146.8 247.7,142.0 231.1,136.8C214.6,131.6 186.8,126.2 169.1,120.1C151.4,114.1 135.9,103.4 125.0,100.4C114.0,97.4 110.1,101.1 103.6,102.1C97.0,103.2 88.7,105.7 85.7,106.5'

const DAY = 86_400_000
/** The crossing takes about 30 days when no arrival date is known. */
const USUAL_CROSSING = 30 * DAY

/** How far a ship at sea has come, from 0 to 1, or null when its departure is unknown. */
export function voyageProgress(shipment: Pick<Shipment, 'status' | 'departure_date' | 'eta'>, now = Date.now()) {
    if (shipment.status !== 'shipped' || !shipment.departure_date) return null
    const departure = new Date(shipment.departure_date).getTime()
    const arrival = shipment.eta ? new Date(shipment.eta).getTime() : departure + USUAL_CROSSING
    if (arrival <= departure) return null
    return Math.min(0.97, Math.max(0.03, (now - departure) / (arrival - departure)))
}

export interface Voyage {
    name: string
    progress: number
}

export function SeaMap({ voyages, className }: { voyages: Voyage[]; className?: string }) {
    const { text } = useText()
    const route = useRef<SVGPathElement>(null)
    const [ships, setShips] = useState<{ name: string; x: number; y: number }[]>([])
    const furthest = Math.max(0, ...voyages.map(voyage => voyage.progress))
    const key = voyages.map(voyage => `${voyage.name}:${voyage.progress}`).join()

    useEffect(() => {
        const path = route.current
        if (!path) return
        const length = path.getTotalLength()
        setShips(
            voyages.map(({ name, progress }) => {
                const { x, y } = path.getPointAtLength(length * progress)
                return { name, x, y }
            })
        )
        // The key holds everything the positions depend on.
    }, [key])

    return (
        <svg viewBox="0 0 1000 420" className={clsx('mask-y-from-92%', className)} role="img" aria-label={text.today.shipments} direction="ltr">
            <image href="/route-land.svg" width="1000" height="420" />
            <path ref={route} d={ROUTE} fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 11" />
            <path
                d={ROUTE}
                pathLength={1}
                fill="none"
                stroke="var(--brand)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${furthest} 2`}
                className="transition-[stroke-dasharray] duration-300 ease-glide"
                opacity={furthest ? 1 : 0}
            />
            <Port x={916} y={103} name={text.stage.korea} anchor="end" />
            <Port x={86} y={106} name={text.stage.algeria} anchor="start" />
            {ships.map(ship => (
                <g key={ship.name} transform={`translate(${ship.x} ${ship.y})`}>
                    <circle r="22" fill="var(--brand)" fillOpacity=".3" />
                    <circle r="11" fill="var(--brand)" stroke="#fff" strokeWidth="4" />
                    <text y="-34" textAnchor="middle" fill="#fff" className="text-[40px] font-semibold sm:text-[24px]">
                        {ship.name}
                    </text>
                </g>
            ))}
        </svg>
    )
}

const Port = ({ x, y, name, anchor }: { x: number; y: number; name: string; anchor: 'start' | 'end' }) => (
    <g>
        <circle cx={x} cy={y} r="8" fill="#fff" />
        <text x={anchor === 'end' ? x + 60 : x - 60} y={y - 26} textAnchor={anchor} fill="#fff" className="text-[40px] font-semibold sm:text-[24px]">
            {name}
        </text>
    </g>
)
