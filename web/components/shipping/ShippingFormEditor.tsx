'use client'

import MediaPicker from '@/components/MediaPicker'
import { BackLink, Button, buttonClass, ErrorNote, Input, Panel, Select, SuggestInput, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { isCompleted, ShippingFormFields } from '@/lib/shipping-forms'
import { parseStoredUrls } from '@/lib/storage'
import { FormEvent, ReactNode, useState } from 'react'

const CARRIERS = ['CMA CGM', 'Maersk', 'COSCO', 'HMM', 'CIG Shipping']
const IMAGES = { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }

interface ShippingFormEditorProps {
    initial: ShippingFormFields
    onSave: (fields: ShippingFormFields) => Promise<unknown>
    cancelHref: string
    notice?: ReactNode
}

export default function ShippingFormEditor({ initial, onSave, cancelHref, notice }: ShippingFormEditorProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [fields, setFields] = useState<ShippingFormFields>({ ...initial, status: isCompleted(initial) ? 'completed' : 'pending' })
    const set = (changes: Partial<ShippingFormFields>) => setFields(current => ({ ...current, ...changes }))
    const bind = (name: keyof ShippingFormFields) => ({
        value: fields[name] ?? '',
        onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }),
    })

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(() =>
            onSave({
                ...fields,
                shipping_provider: fields.shipping_provider || null,
                shipment_month: fields.shipment_month || null,
            })
        )
    }

    const documentPicker = (name: 'passport_photo_url' | 'id_card_url' | 'id_card_back_url', label: string) => (
        <MediaPicker
            label={label}
            files={fields[name] ? [fields[name]] : []}
            onChange={urls => set({ [name]: urls[0] || null })}
            bucket="documents"
            folder={name === 'passport_photo_url' ? 'passport-photos' : 'id-cards'}
            accept={IMAGES}
            maxFiles={1}
        />
    )

    return (
        <form onSubmit={save} className="space-y-4">
            <Panel title={text.sales.client}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.common.name} required {...bind('name')} />
                    <Input label={text.common.phone} type="tel" dir="ltr" required {...bind('phone')} />
                    <Input label={text.common.email} type="email" dir="ltr" {...bind('email')} />
                    <Input label={text.sales.address} {...bind('address')} />
                    <Input label={text.forms.city} {...bind('zip_number')} />
                    <Input label={text.sales.postalCode} dir="ltr" {...bind('code_postal')} />
                    <Input label={text.sales.passportNumber} dir="ltr" {...bind('passport_number')} />
                    <Input label={text.sales.nin} dir="ltr" {...bind('id_card_number')} />
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    {documentPicker('passport_photo_url', text.sales.passport)}
                    {documentPicker('id_card_url', text.sales.idFront)}
                    {documentPicker('id_card_back_url', text.sales.idBack)}
                </div>
            </Panel>
            <Panel title={text.sales.car}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.forms.vehicle} required {...bind('vehicle_model')} />
                    <Input label={text.stock.vin} dir="ltr" required {...bind('vin_number')} />
                    <SuggestInput label={text.forms.carrier} options={CARRIERS} {...bind('shipping_provider')} />
                    <Input label={text.forms.month} type="month" {...bind('shipment_month')} />
                    <Select label={text.forms.status} {...bind('status')}>
                        <option value="pending">{text.forms.pending}</option>
                        <option value="completed">{text.forms.completed}</option>
                    </Select>
                    <Textarea className="sm:col-span-2" label={text.common.note} {...bind('notes')} />
                </div>
                <div className="mt-6">
                    <MediaPicker
                        label={text.forms.photos}
                        files={parseStoredUrls(fields.vehicle_photos_urls)}
                        onChange={urls => set({ vehicle_photos_urls: urls.join(',') })}
                        bucket="vehicle-photos"
                        folder="photos"
                        accept={IMAGES}
                        maxFiles={12}
                    />
                </div>
            </Panel>
            {notice}
            <ErrorNote>{error}</ErrorNote>
            <div className="flex justify-end gap-2">
                <BackLink parent={cancelHref} className={buttonClass()}>
                    {text.common.cancel}
                </BackLink>
                <Button type="submit" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            </div>
        </form>
    )
}
