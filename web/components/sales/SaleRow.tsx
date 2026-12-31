'use client'

import { Badge, buttonClass, ButtonLink, Money } from '@/components/ui'
import { CarThumb } from '@/components/ui/CarCut'
import { useText } from '@/hooks/useText'
import { whatsappLink } from '@/lib/phone'
import { remaining, Sale, saleCar, saleStage } from '@/lib/sales'
import { MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'

/** The details that are known, on one line. Each keeps its own reading direction. */
const Line = ({ label, values }: { label?: string; values: (string | number | false | null | undefined)[] }) => {
    const known = values.filter(Boolean)
    if (known.length === 0) return null
    return (
        <p className="text-xs break-words text-muted sm:text-sm">
            {label && `${label}: `}
            {known.map((value, index) => (
                <span key={index}>
                    {index > 0 && ', '}
                    <bdi>{value}</bdi>
                </span>
            ))}
        </p>
    )
}

/** One sold car: the car, its client, the money, and the papers. The whole row opens the sale file. */
export default function SaleRow({ sale }: { sale: Sale }) {
    const { text, formatDate, formatKm } = useText()
    const left = remaining(sale)
    const stage = saleStage(sale)
    const isCancelled = stage === 'cancelled'
    const chat = whatsappLink(sale.customer_phone)
    const energy = (text.stock.energies as Record<string, string>)[sale.car_energy || ''] ?? sale.car_energy

    return (
        <li className="relative grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-raised sm:px-6 lg:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_auto_auto] lg:gap-y-0.5">
            <div className="col-span-2 flex items-center gap-3 lg:contents">
                <CarThumb model={sale.car_model} className="lg:row-span-2 lg:self-center" />
                <Link href={`/sales/details?id=${sale.id}`} className="font-semibold after:absolute after:inset-0 lg:self-end">
                    <bdi>{saleCar(sale)}</bdi>
                </Link>
            </div>
            <div className="min-w-0 lg:col-start-2 lg:row-start-2">
                <Line values={[sale.car_trim, sale.car_color]} />
                <Line values={[sale.car_milage && formatKm(sale.car_milage), energy]} />
                <Line values={[sale.car_vin]} />
                <Line values={[!isCancelled && text.stage[stage], sale.batch_name]} />
                <Line values={[formatDate(sale.transaction_date)]} />
            </div>
            <div className="min-w-0 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:self-center">
                <p className="font-semibold">
                    <bdi>{sale.customer_name}</bdi>
                </p>
                <Line values={[sale.customer_phone]} />
                <Line values={[sale.customer_address]} />
                <Line label={sale.customer_id_card ? text.sales.idShort : text.sales.passport} values={[sale.customer_id_card || sale.passport_number]} />
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 lg:col-span-1 lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:flex-col lg:items-end lg:justify-center">
                <Money amount={sale.amount} className="font-semibold" />
                {left > 0 ? (
                    <span className="text-sm font-medium text-brand-text">
                        {text.sales.left}: <Money amount={left} />
                    </span>
                ) : (
                    !isCancelled && <span className="text-sm text-ok">{text.sales.fullyPaid}</span>
                )}
                {isCancelled && <Badge tone="danger">{text.stage.cancelled}</Badge>}
            </div>
            <div className="relative col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:col-start-5 lg:row-span-2 lg:row-start-1">
                <ButtonLink small href={`/finance/contract?id=${sale.id}`}>
                    {text.sales.contract}
                </ButtonLink>
                <ButtonLink small href={`/finance/invoice?id=${sale.id}`}>
                    {text.sales.order}
                </ButtonLink>
                {sale.customer_phone && (
                    <a href={`tel:${sale.customer_phone}`} aria-label={`${text.common.call}: ${sale.customer_name}`} className={buttonClass('plain', true)}>
                        <Phone className="h-4 w-4" aria-hidden />
                    </a>
                )}
                {chat && (
                    <a href={chat} target="_blank" rel="noopener noreferrer" aria-label={`${text.common.whatsapp}: ${sale.customer_name}`} className={buttonClass('whatsapp', true)}>
                        <MessageCircle className="h-4 w-4" aria-hidden />
                    </a>
                )}
            </div>
        </li>
    )
}
