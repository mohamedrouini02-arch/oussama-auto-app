'use client'

import AssignCarDialog from '@/components/stock/AssignCarDialog'
import ShareCarDialog from '@/components/stock/ShareCarDialog'
import CarPhoto from '@/components/stock/CarPhoto'
import { Badge, Button, buttonClass, ButtonLink, Fact, LoadState, Money, Page, Panel } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { whatsappLink } from '@/lib/phone'
import { carBuyer, stockCarName, stockStatus, thirdBirthday } from '@/lib/stock'
import { websiteCarUrl } from '@/lib/website'
import { deleteCar, fetchCar, fetchLead, fetchOpenSaleForCar, markReservedCarSold, releaseCar } from '@/lib/workflow-api'
import { ExternalLink, Link2, MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

function CarDetails({ query }: { query: URLSearchParams }) {
    const { text, formatDate } = useText()
    const router = useRouter()
    const { canEdit, isAdmin } = usePermissions()
    const [dialog, setDialog] = useState<'share' | 'reserved' | 'sold' | null>(null)
    const [copied, setCopied] = useState(false)
    const id = query.get('id') || ''
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [car, sale] = await Promise.all([fetchCar(id), fetchOpenSaleForCar(id)])
        const lead = car?.assigned_to_order ? await fetchLead(Number(car.assigned_to_order)) : null
        return { car, sale, lead }
    }, [id])
    const car = data?.car

    if (!data || !car) {
        return (
            <Page title={text.stock.title} back={{ href: '/inventory', label: text.stock.title }}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const status = stockStatus(car)
    const birthday = car.first_registration ? thirdBirthday(car.first_registration) : null
    const buyer = carBuyer(car)
    const buyerChat = whatsappLink(buyer?.phone)
    const otherPhotos = car.photos_urls?.slice(1) || []

    return (
        <Page
            title={stockCarName(car)}
            subtitle={<Badge tone={status === 'available' ? 'ok' : 'neutral'}>{text.stock[status]}</Badge>}
            back={{ href: '/inventory', label: text.stock.title }}
            actions={
                <>
                    {status === 'available' && canEdit(car) && (
                        <>
                            <Button look="primary" onClick={() => setDialog('sold')}>
                                {text.stock.markSold}
                            </Button>
                            <Button look="ink" onClick={() => setDialog('reserved')}>
                                {text.stock.reserve}
                            </Button>
                        </>
                    )}
                    {status === 'reserved' && canEdit(car) && (
                        <ConfirmButton
                            look="primary"
                            label={text.stock.markSold}
                            question={text.stock.soldConfirm}
                            onConfirm={async () => {
                                await markReservedCarSold(id, data.sale?.id ?? null)
                                await reload()
                            }}
                        />
                    )}
                    {status === 'available' && (
                        <Button look="whatsapp" onClick={() => setDialog('share')}>
                            <MessageCircle className="h-4 w-4" aria-hidden />
                            {text.stock.share}
                        </Button>
                    )}
                    {canEdit(car) && <ButtonLink href={`/inventory/edit?id=${id}`}>{text.common.edit}</ButtonLink>}
                </>
            }
        >
            <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <div className="space-y-2">
                    <CarPhoto car={car} className="aspect-[4/5] w-full rounded-lg" />
                    {otherPhotos.length > 0 && (
                        <div className="grid grid-cols-4 gap-2">
                            {otherPhotos.map((photo, index) => (
                                <a key={photo} href={photo} target="_blank" rel="noopener noreferrer">
                                    <img src={photo} alt={`${stockCarName(car)} ${index + 2}`} loading="lazy" className="aspect-[4/5] w-full rounded-md object-cover" />
                                </a>
                            ))}
                        </div>
                    )}
                    {car.video_url && <video src={car.video_url} controls preload="metadata" className="w-full rounded-md bg-night" />}
                </div>
                <div className="space-y-3">
                    <Panel>
                        <Money amount={car.selling_price || 0} millions className="wide text-3xl whitespace-normal sm:text-4xl" />
                        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                            <Fact label={text.stock.mileage}>{car.mileage?.toLocaleString('en-US')}</Fact>
                            <Fact label={text.stock.color}>{car.color}</Fact>
                            <Fact label={text.stock.trim}>{car.trim}</Fact>
                            <Fact label={text.stock.energy}>{(text.stock.energies as Record<string, string>)[car.energy || ''] ?? car.energy}</Fact>
                            <Fact label={text.stock.transmission}>
                                {(text.stock.gearboxes as Record<string, string>)[car.transmission || ''] ?? car.transmission}
                            </Fact>
                            <Fact label={text.stock.location}>{car.location}</Fact>
                            <Fact label={text.stock.firstRegistration}>
                                {birthday && (
                                    <>
                                        {formatDate(car.first_registration)}
                                        <span className={`block text-xs ${birthday < new Date() ? 'text-danger' : 'text-muted'}`}>
                                            {birthday < new Date() ? text.stock.tooOld : text.stock.turnsThree(formatDate(birthday))}
                                        </span>
                                    </>
                                )}
                            </Fact>
                            <Fact label={text.stock.vin}>{car.vin || car.vin_number}</Fact>
                            {isAdmin && <Fact label={text.stock.buying}>{car.buying_price_krw?.toLocaleString('en-US')}</Fact>}
                            <Fact label={text.stock.addedBy}>{car.added_by_name}</Fact>
                        </dl>
                        {car.notes && (
                            <p dir="auto" className="mt-5 rounded-md bg-raised p-3 text-sm whitespace-pre-line">
                                {keepNumbers(car.notes)}
                            </p>
                        )}
                    </Panel>
                    {status === 'available' && (
                        <div className="flex flex-wrap gap-2">
                            <a href={websiteCarUrl(id)} target="_blank" rel="noopener noreferrer" className={buttonClass()}>
                                <ExternalLink className="h-4 w-4" aria-hidden />
                                {text.stock.openSite}
                            </a>
                            <Button
                                onClick={async () => {
                                    await navigator.clipboard.writeText(websiteCarUrl(id))
                                    setCopied(true)
                                }}
                            >
                                <Link2 className="h-4 w-4" aria-hidden />
                                <span aria-live="polite">{copied ? text.stock.copied : text.stock.copyLink}</span>
                            </Button>
                        </div>
                    )}
                    {status !== 'available' && (
                        <Panel>
                            {(data.lead || buyer || data.sale) && (
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm">
                                        {status === 'sold' ? text.stock.soldTo : text.stock.reservedFor}:{' '}
                                        {data.lead ? (
                                            <Link className="font-medium underline" href={`/orders/details?id=${data.lead.id}`}>
                                                {data.lead.customer_name}
                                            </Link>
                                        ) : (
                                            <bdi className="font-medium">{buyer?.name || buyer?.phone || data.sale?.customer_name}</bdi>
                                        )}
                                    </p>
                                    {!data.lead && buyer?.phone && (
                                        <span className="flex gap-2">
                                            <a href={`tel:${buyer.phone}`} className={buttonClass('plain', true)}>
                                                <Phone className="h-4 w-4" aria-hidden />
                                                <bdi>{buyer.phone}</bdi>
                                            </a>
                                            {buyerChat && (
                                                <a href={buyerChat} target="_blank" rel="noopener noreferrer" aria-label={text.common.whatsapp} className={buttonClass('whatsapp', true)}>
                                                    <MessageCircle className="h-4 w-4" aria-hidden />
                                                </a>
                                            )}
                                        </span>
                                    )}
                                </div>
                            )}
                            {data.sale ? (
                                <>
                                    <p className="mb-4 text-sm text-muted">{text.stock.hasSale}</p>
                                    <ButtonLink href={`/sales/details?id=${data.sale.id}`}>{text.leads.openSale}</ButtonLink>
                                </>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {isAdmin && (
                                        <ButtonLink look="primary" href={`/sales/new?${data.lead ? `order_id=${data.lead.id}&` : ''}car_id=${id}`}>
                                            {text.leads.createSale}
                                        </ButtonLink>
                                    )}
                                    {isAdmin && (
                                        <ConfirmButton
                                            look="plain"
                                            label={text.stock.release}
                                            question={text.stock.releaseConfirm}
                                            onConfirm={async () => {
                                                await releaseCar(id, car.assigned_to_order)
                                                await reload()
                                            }}
                                        />
                                    )}
                                </div>
                            )}
                        </Panel>
                    )}
                    {canEdit(car) && !data.sale && (
                        <ConfirmButton
                            label={text.common.delete}
                            question={text.stock.deleteConfirm}
                            onConfirm={async () => {
                                await deleteCar(id)
                                router.push('/inventory')
                            }}
                        />
                    )}
                </div>
            </div>
            {dialog === 'share' && <ShareCarDialog car={car} onClose={() => setDialog(null)} />}
            {(dialog === 'reserved' || dialog === 'sold') && (
                <AssignCarDialog car={car} status={dialog} onClose={() => setDialog(null)} onSaved={reload} />
            )}
        </Page>
    )
}

export default withQuery(CarDetails)
