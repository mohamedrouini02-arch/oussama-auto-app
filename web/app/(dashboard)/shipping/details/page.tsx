'use client'

import { Badge, Button, buttonClass, ButtonLink, ErrorNote, Fact, LoadState, Page, Panel } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { withQuery } from '@/components/ui/with-query'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { usePermissions } from '@/hooks/usePermissions'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { whatsappLink } from '@/lib/phone'
import {
    deleteShippingForm,
    fetchShippingForm,
    isCompleted,
    setShippingFormStatus,
    shippingFormText,
} from '@/lib/shipping-forms'
import { parseStoredUrls, signRecord } from '@/lib/storage'
import { Copy, FileText, MessageCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

function ShippingFormDetails({ query }: { query: URLSearchParams }) {
    const { text, formatDate } = useText()
    const router = useRouter()
    const { canEdit } = usePermissions()
    const { busy, error: actionError, run } = useAction()
    const [copied, setCopied] = useState(false)
    const id = Number(query.get('id'))
    const { data: form, loading, error, reload } = useAsyncData(async () => {
        const stored = await fetchShippingForm(id)
        return stored && signRecord(stored)
    }, [id])

    if (!form) {
        return (
            <Page title={text.forms.title} back={{ href: '/shipping', label: text.forms.title }}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const completed = isCompleted(form)
    const whatsapp = whatsappLink(form.phone, shippingFormText(form))
    const images = [
        { label: text.sales.passport, url: form.passport_photo_url },
        { label: text.sales.idFront, url: form.id_card_url },
        { label: text.sales.idBack, url: form.id_card_back_url },
        ...parseStoredUrls(form.vehicle_photos_urls).map((url, index) => ({ label: `${text.forms.photos} ${index + 1}`, url })),
    ].filter(image => image.url)

    return (
        <Page
            title={<bdi>{form.name}</bdi>}
            subtitle={
                <span className="flex flex-wrap items-center gap-2">
                    {form.vehicle_model}
                    <Badge tone={completed ? 'ok' : 'warn'}>{completed ? text.forms.completed : text.forms.pending}</Badge>
                </span>
            }
            back={{ href: '/shipping', label: text.forms.title }}
            actions={
                <>
                    {form.pdf_url && (
                        <a href={form.pdf_url} target="_blank" rel="noopener noreferrer" className={buttonClass('primary')}>
                            <FileText className="h-4 w-4" aria-hidden />
                            {text.forms.openPdf}
                        </a>
                    )}
                    <Button
                        onClick={async () => {
                            await navigator.clipboard.writeText(shippingFormText(form))
                            setCopied(true)
                        }}
                    >
                        <Copy className="h-4 w-4" aria-hidden />
                        <span aria-live="polite">{copied ? text.forms.copied : text.forms.copy}</span>
                    </Button>
                    {whatsapp && (
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClass('whatsapp')}>
                            <MessageCircle className="h-4 w-4" aria-hidden />
                            {text.common.whatsapp}
                        </a>
                    )}
                    {canEdit(form) && <ButtonLink href={`/shipping/edit?id=${id}`}>{text.common.edit}</ButtonLink>}
                </>
            }
        >
            <div className="space-y-3">
                <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title={text.sales.client}>
                        <dl className="grid grid-cols-2 gap-4">
                            <Fact label={text.common.phone}>
                                <bdi>{form.phone}</bdi>
                            </Fact>
                            <Fact label={text.common.email}>{form.email}</Fact>
                            <Fact label={text.sales.address}>{form.address}</Fact>
                            <Fact label={text.forms.city}>{form.zip_number}</Fact>
                            <Fact label={text.sales.postalCode}>{form.code_postal}</Fact>
                            <Fact label={text.sales.passportNumber}>{form.passport_number}</Fact>
                            <Fact label={text.sales.nin}>{form.id_card_number}</Fact>
                        </dl>
                    </Panel>
                    <Panel title={text.sales.car}>
                        <dl className="grid grid-cols-2 gap-4">
                            <Fact label={text.forms.vehicle}>{form.vehicle_model}</Fact>
                            <Fact label={text.stock.vin}>{form.vin_number}</Fact>
                            <Fact label={text.forms.carrier}>{form.shipping_provider}</Fact>
                            <Fact label={text.forms.month}>{form.shipment_month}</Fact>
                            <Fact label={text.common.date}>{formatDate(form.created_at)}</Fact>
                        </dl>
                        {form.notes && (
                            <p dir="auto" className="mt-4 rounded-md bg-raised p-3 text-sm whitespace-pre-line">
                                {keepNumbers(form.notes)}
                            </p>
                        )}
                    </Panel>
                </div>
                <Panel title={text.sales.documents}>
                    {images.length > 0 && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {images.map(({ label, url }) => (
                                <a key={label} href={url!} target="_blank" rel="noopener noreferrer" className="text-xs">
                                    <img src={url!} alt={label} loading="lazy" className="mb-1 h-36 w-full rounded-md bg-raised object-cover" />
                                    {label}
                                </a>
                            ))}
                        </div>
                    )}
                    {!form.pdf_url && <p className="mt-3 text-sm text-warn">{text.forms.noPdf}</p>}
                    <p className="mt-3 text-xs text-muted">{text.forms.linksExpire}</p>
                </Panel>
                <ErrorNote>{actionError}</ErrorNote>
                {canEdit(form) && (
                    <div className="flex flex-wrap gap-2">
                        <Button
                            disabled={busy}
                            onClick={() =>
                                run(async () => {
                                    await setShippingFormStatus(id, completed ? 'pending' : 'completed')
                                    await reload()
                                })
                            }
                        >
                            {completed ? text.forms.markPending : text.forms.markCompleted}
                        </Button>
                        <ConfirmButton
                            label={text.common.delete}
                            question={text.forms.deleteConfirm}
                            onConfirm={async () => {
                                await deleteShippingForm(id)
                                router.push('/shipping')
                            }}
                        />
                    </div>
                )}
            </div>
        </Page>
    )
}

export default withQuery(ShippingFormDetails)
