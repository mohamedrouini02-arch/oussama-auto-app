'use client'

import MessageComposer from '@/components/MessageComposer'
import CostPanel from '@/components/sales/CostPanel'
import PaymentsPanel from '@/components/sales/PaymentsPanel'
import { Badge, Button, buttonClass, ButtonLink, ErrorNote, Fact, LoadState, Page, Panel } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { RouteLine } from '@/components/ui/RouteLine'
import { withQuery } from '@/components/ui/with-query'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { MessageKind, SALE_MESSAGES } from '@/lib/messages'
import { missingItems, remaining, Sale, saleCar, SaleStage, saleStage } from '@/lib/sales'
import { parseStoredUrls, useSignedUrls } from '@/lib/storage'
import {
    deleteTransaction,
    fetchExchangeRates,
    fetchPayments,
    fetchSale,
    fetchShipments,
    setSaleStage,
} from '@/lib/workflow-api'
import { MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const isMessageKind = (value: string): value is (typeof SALE_MESSAGES)[number] =>
    (SALE_MESSAGES as readonly string[]).includes(value)

function suggestedMessage(sale: Sale): MessageKind {
    const stage = saleStage(sale)
    if (missingItems(sale).includes('identity')) return 'documents'
    if (isMessageKind(stage)) return stage
    return remaining(sale) > 0 ? 'payment' : 'documents'
}

function SaleDetails({ query }: { query: URLSearchParams }) {
    const { text, formatDate } = useText()
    const router = useRouter()
    const stageChange = useAction()
    const [message, setMessage] = useState<MessageKind | null>(null)
    const id = query.get('id') || ''
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sale, payments, shipments, rates] = await Promise.all([
            fetchSale(id),
            fetchPayments(id),
            fetchShipments(),
            fetchExchangeRates(),
        ])
        return { sale, payments, shipment: shipments.find(row => row.name === sale?.batch_name), rates }
    }, [id])
    const sale = data?.sale

    if (!data || !sale) {
        return (
            <Page title={text.sales.title} back={{ href: '/sales', label: text.sales.title }}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const stage = saleStage(sale)
    const missing = missingItems(sale)
    const changeStage = async (next: SaleStage) => {
        const changed = await stageChange.run(async () => {
            await setSaleStage(id, next)
            await reload()
        })
        // The client is waiting for this news, so the message is ready to send.
        if (changed && isMessageKind(next)) setMessage(next)
    }

    return (
        <Page
            title={saleCar(sale)}
            subtitle={
                <span className="flex flex-wrap items-center gap-2">
                    {sale.order_number && <bdi>#{sale.order_number}</bdi>}
                    <bdi>{sale.customer_name}</bdi>
                    {stage === 'cancelled' && <Badge tone="danger">{text.stage.cancelled}</Badge>}
                </span>
            }
            back={{ href: '/sales', label: text.sales.title }}
            actions={
                <>
                    <Button look="whatsapp" onClick={() => setMessage(suggestedMessage(sale))}>
                        <MessageCircle className="h-4 w-4" aria-hidden />
                        {text.common.message}
                    </Button>
                    <a href={`tel:${sale.customer_phone}`} className={buttonClass()}>
                        <Phone className="h-4 w-4" aria-hidden />
                        {text.common.call}
                    </a>
                    <ButtonLink href={`/sales/edit?id=${id}`}>{text.common.edit}</ButtonLink>
                </>
            }
        >
            <div className="space-y-4">
                {stage !== 'cancelled' && (
                    <Panel>
                        <RouteLine stage={stage} onSelect={changeStage} disabled={stageChange.busy} />
                    </Panel>
                )}
                <ErrorNote>{stageChange.error}</ErrorNote>
                <div className="grid items-start gap-4 lg:grid-cols-2">
                    <div className="space-y-4">
                        <PaymentsPanel sale={sale} payments={data.payments} onChanged={reload} />
                        <CostPanel key={sale.updated_at} sale={sale} currentRates={data.rates} onChanged={reload} />
                    </div>
                    <div className="space-y-4">
                        <DocumentsPanel sale={sale} />
                        <Panel
                            title={text.sales.client}
                            aside={
                                sale.related_order_id && (
                                    <Link className="text-sm text-brand-text underline" href={`/orders/details?id=${sale.related_order_id}`}>
                                        {text.sales.leadLink}
                                    </Link>
                                )
                            }
                        >
                            <dl className="grid grid-cols-2 gap-4">
                                <Fact label={text.common.phone}>
                                    <bdi>{sale.customer_phone}</bdi>
                                </Fact>
                                <Fact label={text.sales.nin}>{sale.customer_id_card}</Fact>
                                <Fact label={text.sales.passportNumber}>{sale.passport_number}</Fact>
                                <Fact label={text.sales.address}>
                                    {[sale.customer_address, sale.customer_postal_code].filter(Boolean).join(', ')}
                                </Fact>
                            </dl>
                        </Panel>
                        <Panel title={text.sales.car}>
                            <dl className="grid grid-cols-2 gap-4">
                                <Fact label={text.stock.vin}>{sale.car_vin}</Fact>
                                <Fact label={text.sales.trim}>{sale.car_trim}</Fact>
                                <Fact label={text.sales.color}>{sale.car_color}</Fact>
                                <Fact label={text.sales.mileage}>{sale.car_milage && `${sale.car_milage.toLocaleString('en-US')} km`}</Fact>
                                <Fact label={text.sales.shipment}>
                                    {sale.batch_name && (
                                        <Link className="underline" href="/shipments">
                                            {sale.batch_name}
                                        </Link>
                                    )}
                                </Fact>
                                <Fact label={text.sales.saleDate}>{formatDate(sale.transaction_date)}</Fact>
                            </dl>
                            <VehiclePhotos urls={parseStoredUrls(sale.vehicle_photos_urls)} label={text.sales.photos} />
                        </Panel>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                    {stage === 'cancelled' ? (
                        <>
                            <Button disabled={stageChange.busy} onClick={() => changeStage('confirmed')}>
                                {text.sales.restore}
                            </Button>
                            <ConfirmButton
                                label={text.common.delete}
                                question={text.sales.deleteConfirm}
                                onConfirm={async () => {
                                    await deleteTransaction(id)
                                    router.push('/sales')
                                }}
                            />
                        </>
                    ) : (
                        <ConfirmButton
                            label={text.sales.cancelSale}
                            question={text.sales.cancelConfirm}
                            onConfirm={async () => {
                                await setSaleStage(id, 'cancelled')
                                await reload()
                            }}
                        />
                    )}
                    {missing.length === 0 && stage !== 'cancelled' && <Badge tone="ok">{text.sales.fileComplete}</Badge>}
                </div>
            </div>

            {message && (
                <MessageComposer
                    phone={sale.customer_phone}
                    data={{
                        name: sale.customer_name,
                        car: saleCar(sale),
                        remaining: remaining(sale),
                        vin: sale.car_vin,
                        eta: data.shipment?.eta && data.shipment.eta.split('-').reverse().join('/'),
                    }}
                    kinds={SALE_MESSAGES}
                    initialKind={message}
                    onClose={() => setMessage(null)}
                />
            )}
        </Page>
    )
}

function DocumentsPanel({ sale }: { sale: Sale }) {
    const { text } = useText()
    const files = [
        { label: text.sales.idFront, url: sale.id_card_url },
        { label: text.sales.idBack, url: sale.id_card_back_url },
        { label: text.sales.passport, url: sale.passport_photo_url },
    ]
    const openable = useSignedUrls(files.flatMap(file => file.url || []))
    // A passport replaces both sides of the ID card.
    const identityMissing = missingItems(sale).includes('identity')

    return (
        <Panel title={text.sales.documents}>
            <div className="grid grid-cols-3 gap-2">
                {files.map(({ label, url }) =>
                    url ? (
                        <a key={label} href={openable(url)} target="_blank" rel="noopener noreferrer" className="block text-xs">
                            <img src={openable(url)} alt={label} className="mb-1 h-24 w-full rounded-md border border-line bg-raised object-cover" />
                            {label}
                        </a>
                    ) : (
                        <Link key={label} href={`/sales/edit?id=${sale.id}`} className="block text-xs">
                            <span
                                className={`mb-1 grid h-24 place-items-center rounded-md border border-dashed ${identityMissing ? 'border-warn bg-warn-tint text-warn' : 'border-line text-muted'}`}
                            >
                                {identityMissing ? text.sales.missingFile : text.common.none}
                            </span>
                            {label}
                        </Link>
                    )
                )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink small href={`/finance/invoice?id=${sale.id}`}>
                    {text.sales.order}
                </ButtonLink>
                <ButtonLink small href={`/finance/contract?id=${sale.id}`}>
                    {text.sales.contract}
                </ButtonLink>
                <ButtonLink small href={`/shipping/new?transaction_id=${sale.id}`}>
                    {text.sales.shippingForm}
                </ButtonLink>
            </div>
            {missingItems(sale).length > 0 && (
                <p className="mt-4 flex flex-wrap items-center gap-1.5 text-sm">
                    {text.sales.missingFile}:
                    {missingItems(sale).map(item => (
                        <Badge key={item} tone="warn">
                            {text.sales.missing[item]}
                        </Badge>
                    ))}
                </p>
            )}
        </Panel>
    )
}

function VehiclePhotos({ urls, label }: { urls: string[]; label: string }) {
    const openable = useSignedUrls(urls)
    if (urls.length === 0) return null
    return (
        <div className="mt-4 grid grid-cols-4 gap-2">
            {urls.map((url, index) => (
                <a key={url} href={openable(url)} target="_blank" rel="noopener noreferrer">
                    <img src={openable(url)} alt={`${label} ${index + 1}`} loading="lazy" className="aspect-[4/5] w-full rounded-md object-cover" />
                </a>
            ))}
        </div>
    )
}

export default withQuery(SaleDetails)
