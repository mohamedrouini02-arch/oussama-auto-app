'use client'

import MediaPicker, { ExtractedClientData } from '@/components/MediaPicker'
import { BackLink, Button, buttonClass, ErrorNote, Input, Panel, Select, SuggestInput } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { CAR_MODELS, ENERGIES, GEARBOXES, modelsOf } from '@/lib/car-options'
import { Sale, Shipment } from '@/lib/sales'
import { parseStoredUrls } from '@/lib/storage'
import { FormEvent, useState } from 'react'

const IMAGES = { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }
const ORIGINS = ['South Korea', 'China', 'Other'] as const
const TRANSPORTS = ['RORO', 'Conteneur', 'Autre'] as const

const TEXT_FIELDS = [
    'order_number',
    'batch_name',
    'delivery_method',
    'customer_name',
    'customer_phone',
    'customer_email',
    'customer_address',
    'customer_postal_code',
    'customer_id_card',
    'passport_number',
    'passport_photo_url',
    'id_card_url',
    'id_card_back_url',
    'car_brand',
    'car_model',
    'car_trim',
    'car_color',
    'car_energy',
    'car_transmission',
    'country_of_origin',
    'car_vin',
    'payment_method',
] as const

type TextField = (typeof TEXT_FIELDS)[number]
type FormState = Record<TextField | 'transaction_date' | 'car_year' | 'car_milage' | 'amount' | 'paid', string>

const DEFAULTS: Partial<FormState> = {
    delivery_method: 'RORO',
    car_energy: 'Essence',
    car_transmission: 'Automatique',
    country_of_origin: 'South Korea',
    payment_method: 'Espèce',
}

const toText = (value: string | number | null | undefined) => (value == null ? '' : String(value))
const toNumber = (value: string) => (value.trim() === '' ? null : Number(value))

function initialState(sale: Partial<Sale>, isNew: boolean): FormState {
    const texts = Object.fromEntries(
        TEXT_FIELDS.map(name => [name, toText(sale[name]) || (isNew ? DEFAULTS[name] || '' : '')])
    ) as Record<TextField, string>
    return {
        ...texts,
        transaction_date: (sale.transaction_date || new Date().toISOString()).slice(0, 10),
        car_year: toText(sale.car_year),
        car_milage: toText(sale.car_milage),
        amount: toText(sale.amount),
        paid: '',
    }
}

const paymentStatus = (paid: number, amount: number) => (paid >= amount ? 'Paid' : paid > 0 ? 'Partial' : 'Pending')

interface SaleFormProps {
    sale: Partial<Sale>
    isNew: boolean
    shipments: Shipment[]
    onSave: (changes: Partial<Sale> & Pick<Sale, 'amount' | 'customer_name'>) => Promise<unknown>
    cancelHref: string
}

export default function SaleForm({ sale, isNew, shipments, onSave, cancelHref }: SaleFormProps) {
    const { text } = useText()
    const { busy, error, run, setError } = useAction()
    const [form, setForm] = useState(() => initialState(sale, isNew))
    const [photos, setPhotos] = useState(() => parseStoredUrls(sale.vehicle_photos_urls))

    const set = (changes: Partial<FormState>) => setForm(current => ({ ...current, ...changes }))
    const bind = (name: keyof FormState, transform = (value: string) => value) => ({
        value: form[name],
        onChange: (event: { target: { value: string } }) => set({ [name]: transform(event.target.value) }),
    })
    const upper = (value: string) => value.toUpperCase()

    const fillFromScan = (scan: ExtractedClientData) =>
        setForm(current => ({
            ...current,
            customer_name: current.customer_name || scan.customerName || '',
            customer_id_card: current.customer_id_card || scan.customerIdCard || '',
            passport_number: current.passport_number || scan.passportNumber || '',
        }))

    const save = (event: FormEvent) => {
        event.preventDefault()
        const amount = Number(form.amount)
        const paid = isNew ? Number(form.paid) || 0 : sale.paid_amount || 0
        if (paid > amount) {
            setError(isNew ? text.sales.overPaid : text.sales.belowPaid)
            return
        }
        const texts = Object.fromEntries(TEXT_FIELDS.map(name => [name, form[name].trim() || null])) as Pick<Sale, TextField>
        run(() =>
            onSave({
                ...texts,
                amount,
                ...(isNew && { paid_amount: paid }),
                payment_status: paymentStatus(paid, amount),
                transaction_date: form.transaction_date,
                car_year: toNumber(form.car_year),
                car_milage: toNumber(form.car_milage),
                vehicle_photos_urls: photos.length ? photos : null,
            })
        )
    }

    const documentPicker = (name: 'passport_photo_url' | 'id_card_url' | 'id_card_back_url', label: string) => (
        <MediaPicker
            label={label}
            documentType={name === 'passport_photo_url' ? 'passport' : name === 'id_card_url' ? 'id_front' : 'id_back'}
            files={form[name] ? [form[name]] : []}
            onChange={urls => set({ [name]: urls[0] || '' })}
            bucket="documents"
            folder={name === 'passport_photo_url' ? 'passport-photos' : 'id-cards'}
            accept={IMAGES}
            maxFiles={1}
            onDataExtracted={fillFromScan}
        />
    )

    return (
        <form onSubmit={save} className="space-y-4">
            <Panel title={text.sales.client}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.common.name} required {...bind('customer_name')} />
                    <Input label={text.common.phone} type="tel" dir="ltr" required {...bind('customer_phone')} />
                    <Input label={text.sales.nin} dir="ltr" inputMode="numeric" {...bind('customer_id_card')} />
                    <Input label={text.sales.passportNumber} dir="ltr" {...bind('passport_number')} />
                    <Input label={text.sales.address} {...bind('customer_address')} />
                    <Input label={text.sales.postalCode} dir="ltr" inputMode="numeric" {...bind('customer_postal_code')} />
                    <Input label={text.common.email} type="email" dir="ltr" {...bind('customer_email')} />
                </div>
                <p className="mt-6 mb-3 text-sm text-muted">{text.sales.scanHint}</p>
                <div className="grid gap-4 sm:grid-cols-3">
                    {documentPicker('id_card_url', text.sales.idFront)}
                    {documentPicker('id_card_back_url', text.sales.idBack)}
                    {documentPicker('passport_photo_url', text.sales.passport)}
                </div>
            </Panel>

            <Panel title={text.sales.car}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <SuggestInput label={text.stock.brand} required options={Object.keys(CAR_MODELS)} {...bind('car_brand', upper)} />
                    <SuggestInput label={text.stock.model} required options={modelsOf(form.car_brand)} {...bind('car_model', upper)} />
                    <Input label={text.sales.trim} {...bind('car_trim', upper)} />
                    <Input label={text.stock.year} type="number" min={1990} max={new Date().getFullYear() + 1} {...bind('car_year')} />
                    <Input label={text.sales.color} {...bind('car_color', upper)} />
                    <Input label={text.stock.mileage} type="number" min={0} {...bind('car_milage')} />
                    <Select label={text.stock.energy} {...bind('car_energy')}>
                        <option value="">{text.common.notSet}</option>
                        {ENERGIES.map(value => (
                            <option key={value} value={value}>
                                {text.stock.energies[value]}
                            </option>
                        ))}
                    </Select>
                    <Select label={text.stock.transmission} {...bind('car_transmission')}>
                        <option value="">{text.common.notSet}</option>
                        {GEARBOXES.map(value => (
                            <option key={value} value={value}>
                                {text.stock.gearboxes[value]}
                            </option>
                        ))}
                    </Select>
                    <Input label={text.stock.vin} dir="ltr" {...bind('car_vin', upper)} />
                    <Select label={text.sales.origin} {...bind('country_of_origin')}>
                        {ORIGINS.map(value => (
                            <option key={value} value={value}>
                                {text.sales.origins[value]}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="mt-6">
                    <MediaPicker
                        label={text.sales.photos}
                        files={photos}
                        onChange={setPhotos}
                        bucket="vehicle-photos"
                        folder="photos"
                        accept={IMAGES}
                        maxFiles={12}
                    />
                </div>
            </Panel>

            <Panel title={text.sales.price}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input label={`${text.sales.price} (DZD)`} type="number" min={1} step="any" required {...bind('amount')} />
                    {isNew && <Input label={text.sales.firstPayment} type="number" min={0} step="any" {...bind('paid')} />}
                    <Select label={text.sales.method} {...bind('payment_method')}>
                        <option value="Espèce">{text.sales.cash}</option>
                        <option value="Carte bancaire / Virement">{text.sales.transfer}</option>
                    </Select>
                    <Input label={text.sales.saleDate} type="date" required {...bind('transaction_date')} />
                    <Input label={text.sales.orderNumber} dir="ltr" {...bind('order_number')} />
                    <Select label={text.sales.shipment} {...bind('batch_name')}>
                        <option value="">{text.sales.noShipment}</option>
                        {shipments
                            .filter(shipment => !shipment.is_archived || shipment.name === form.batch_name)
                            .map(shipment => (
                                <option key={shipment.id} value={shipment.name}>
                                    {shipment.name}
                                </option>
                            ))}
                    </Select>
                    <Select label={text.sales.delivery} {...bind('delivery_method')}>
                        {TRANSPORTS.map(value => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </Select>
                </div>
            </Panel>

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
