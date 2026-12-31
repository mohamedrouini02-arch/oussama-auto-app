'use client'

import CarMediaFields from '@/components/stock/CarMediaFields'
import { BackLink, Button, buttonClass, ErrorNote, Input, Money, Panel, Select, SuggestInput, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { CAR_MODELS, ENERGIES, GEARBOXES, modelsOf } from '@/lib/car-options'
import { StockCar } from '@/lib/leads'
import { StockCheck, unusualValues } from '@/lib/stock'
import { FormEvent, useState } from 'react'

const TEXT_FIELDS = ['brand', 'model', 'trim', 'color', 'energy', 'transmission', 'location', 'vin', 'added_by_name', 'notes', 'first_registration'] as const
const NUMBER_FIELDS = ['year', 'mileage', 'selling_price', 'buying_price_krw'] as const
type FieldName = (typeof TEXT_FIELDS)[number] | (typeof NUMBER_FIELDS)[number]

const DEFAULTS: Partial<Record<FieldName, string>> = {
    year: String(new Date().getFullYear()),
    location: 'Korea',
    energy: 'Essence',
    transmission: 'Automatique',
}

interface CarFormProps {
    car?: StockCar
    onSave: (car: Partial<StockCar>) => Promise<unknown>
    cancelHref: string
}

export default function CarForm({ car, onSave, cancelHref }: CarFormProps) {
    const { text, formatDate } = useText()
    const { busy, error, run } = useAction()
    const [fields, setFields] = useState(
        () =>
            Object.fromEntries(
                [...TEXT_FIELDS, ...NUMBER_FIELDS].map(name => [name, car ? String(car[name] ?? '') : DEFAULTS[name] || ''])
            ) as Record<FieldName, string>
    )
    const [photos, setPhotos] = useState(car?.photos_urls || [])
    const [video, setVideo] = useState(car?.video_url || '')
    const [checks, setChecks] = useState<StockCheck[]>([])

    const bind = (name: FieldName) => ({
        value: fields[name],
        onChange: (event: { target: { value: string } }) => {
            setChecks([])
            setFields(current => ({ ...current, [name]: event.target.value }))
        },
    })

    const save = (event: FormEvent) => {
        event.preventDefault()
        const texts = Object.fromEntries(TEXT_FIELDS.map(name => [name, fields[name].trim() || null]))
        const numbers = {
            year: Number(fields.year),
            mileage: fields.mileage ? Number(fields.mileage) : null,
            selling_price: fields.selling_price ? Number(fields.selling_price) : null,
            buying_price_krw: fields.buying_price_krw ? Number(fields.buying_price_krw) : null,
        }
        const unusual = unusualValues(numbers)
        if (unusual.length > 0 && checks.length === 0) {
            setChecks(unusual)
            return
        }
        run(() => onSave({ ...texts, ...numbers, photos_urls: photos, video_url: video || null }))
    }

    return (
        <form onSubmit={save} className="space-y-4">
            <Panel title={text.stock.photos}>
                <CarMediaFields photos={photos} onPhotosChange={setPhotos} video={video} onVideoChange={setVideo} />
            </Panel>
            <Panel title={text.sales.car}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <SuggestInput label={text.stock.brand} required options={Object.keys(CAR_MODELS)} {...bind('brand')} />
                    <SuggestInput label={text.stock.model} required options={modelsOf(fields.brand)} {...bind('model')} />
                    <Input label={text.stock.trim} {...bind('trim')} />
                    <Input label={text.stock.year} type="number" required {...bind('year')} />
                    <Input
                        label={text.stock.firstRegistration}
                        type="date"
                        hint={car?.first_registration ? formatDate(car.first_registration) : undefined}
                        {...bind('first_registration')}
                    />
                    <Input label={text.stock.mileage} type="number" min={0} required {...bind('mileage')} />
                    <Input label={text.stock.color} {...bind('color')} />
                    <Select label={text.stock.energy} {...bind('energy')}>
                        <option value="">{text.common.notSet}</option>
                        {ENERGIES.map(value => (
                            <option key={value} value={value}>
                                {text.stock.energies[value]}
                            </option>
                        ))}
                    </Select>
                    <Select label={text.stock.transmission} {...bind('transmission')}>
                        <option value="">{text.common.notSet}</option>
                        {GEARBOXES.map(value => (
                            <option key={value} value={value}>
                                {text.stock.gearboxes[value]}
                            </option>
                        ))}
                    </Select>
                    <Input label={text.stock.location} required {...bind('location')} />
                    <Input label={text.stock.vin} dir="ltr" {...bind('vin')} />
                    <Input label={text.stock.addedBy} {...bind('added_by_name')} />
                    <Textarea className="sm:col-span-2 lg:col-span-3" label={text.stock.notes} {...bind('notes')} />
                </div>
            </Panel>
            <Panel title={text.sales.price}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label={text.stock.selling}
                        type="number"
                        min={1}
                        required
                        hint={Number(fields.selling_price) > 0 && <Money amount={Number(fields.selling_price)} millions />}
                        {...bind('selling_price')}
                    />
                    <Input label={text.stock.buying} type="number" min={0} {...bind('buying_price_krw')} />
                </div>
            </Panel>
            {checks.length > 0 && (
                <ul role="alert" className="space-y-1 rounded-md bg-warn-tint px-4 py-3 text-sm text-warn">
                    {checks.map(check => (
                        <li key={check}>{text.stock.checks[check]}</li>
                    ))}
                </ul>
            )}
            <ErrorNote>{error}</ErrorNote>
            <div className="flex justify-end gap-2">
                <BackLink parent={cancelHref} className={buttonClass()}>
                    {text.common.cancel}
                </BackLink>
                <Button type="submit" look="primary" disabled={busy}>
                    {busy ? text.common.saving : checks.length > 0 ? text.stock.checks.save : text.common.save}
                </Button>
            </div>
        </form>
    )
}
