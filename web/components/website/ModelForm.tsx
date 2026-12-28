'use client'

import MediaPicker from '@/components/MediaPicker'
import { Button, ButtonLink, ErrorNote, Input, Money, Panel, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { CATEGORIES, modelSlug, ORIGINS, storedImage, websiteImageUrl, WebsiteModel } from '@/lib/website-content'
import { FormEvent, useState } from 'react'

const TEXT_FIELDS = [
    'brand', 'brand_ar', 'brand_fr', 'model', 'model_ar', 'model_fr', 'description_ar', 'description_fr',
    'engine', 'engine_fr', 'transmission', 'transmission_fr', 'fuel_type', 'fuel_type_fr', 'category', 'origin',
] as const
const NUMBER_FIELDS = ['year', 'end_year', 'price_min', 'price_max', 'seats', 'sort_order'] as const
const LIST_FIELDS = ['features', 'features_fr', 'colors', 'colors_fr'] as const
type FieldName = (typeof TEXT_FIELDS)[number] | (typeof NUMBER_FIELDS)[number] | (typeof LIST_FIELDS)[number]

const DEFAULTS: Partial<Record<FieldName, string>> = {
    year: String(new Date().getFullYear()),
    transmission: 'أوتوماتيك',
    transmission_fr: 'Automatique',
    fuel_type: 'بنزين',
    fuel_type_fr: 'Essence',
    seats: '5',
    category: 'sedan',
    origin: 'korean',
    sort_order: '0',
}

const PHOTOS = { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }

const toLines = (value: unknown) => (Array.isArray(value) ? value.join('\n') : String(value ?? ''))
const fromLines = (value: string) => value.split('\n').map(line => line.trim()).filter(Boolean)

interface ModelFormProps {
    model?: WebsiteModel
    onSave: (fields: Partial<WebsiteModel>) => Promise<unknown>
}

export default function ModelForm({ model, onSave }: ModelFormProps) {
    const { text } = useText()
    const { busy, error, run, setError } = useAction()
    const [fields, setFields] = useState(
        () =>
            Object.fromEntries(
                [...TEXT_FIELDS, ...NUMBER_FIELDS, ...LIST_FIELDS].map(name => [name, model ? toLines(model[name]) : DEFAULTS[name] || ''])
            ) as Record<FieldName, string>
    )
    const [slug, setSlug] = useState('')
    const [cover, setCover] = useState(model?.image ? [websiteImageUrl(model.image)] : [])
    const [gallery, setGallery] = useState((model?.images || []).map(websiteImageUrl))
    const newSlug = slug || modelSlug(fields.brand, fields.model)

    const bind = (name: FieldName) => ({
        value: fields[name],
        onChange: (event: { target: { value: string } }) => setFields(current => ({ ...current, [name]: event.target.value })),
    })

    const save = (event: FormEvent) => {
        event.preventDefault()
        if (cover.length === 0) {
            setError(text.website.coverMissing)
            return
        }
        const texts = Object.fromEntries(TEXT_FIELDS.map(name => [name, fields[name].trim()]))
        const lists = Object.fromEntries(LIST_FIELDS.map(name => [name, fromLines(fields[name])]))
        const prices = [Number(fields.price_min), Number(fields.price_max || fields.price_min)]
        run(() =>
            onSave({
                ...texts,
                ...lists,
                // Links to the page keep working, so the address of a published model never changes.
                ...(model ? {} : { slug: newSlug }),
                year: Number(fields.year),
                end_year: fields.end_year ? Number(fields.end_year) : null,
                seats: Number(fields.seats),
                sort_order: Number(fields.sort_order),
                price_min: Math.min(...prices),
                price_max: Math.max(...prices),
                image: storedImage(cover[0]),
                images: gallery.map(storedImage),
            })
        )
    }

    const pair = (label: string, arabic: FieldName, french: FieldName, required = true) => (
        <>
            <Input label={`${label} (${text.website.arabic})`} dir="rtl" required={required} {...bind(arabic)} />
            <Input label={`${label} (${text.website.french})`} dir="ltr" required={required} {...bind(french)} />
        </>
    )
    const longPair = (label: string, arabic: FieldName, french: FieldName, hint?: string) => (
        <>
            <Textarea label={`${label} (${text.website.arabic})`} dir="rtl" hint={hint} rows={4} {...bind(arabic)} />
            <Textarea label={`${label} (${text.website.french})`} dir="ltr" hint={hint} rows={4} {...bind(french)} />
        </>
    )
    const priceHint = (name: 'price_min' | 'price_max') => Number(fields[name]) > 0 && <Money amount={Number(fields[name])} millions />

    return (
        <form onSubmit={save} className="space-y-4">
            <Panel title={text.stock.photos}>
                <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
                    <MediaPicker label={text.website.cover} files={cover} onChange={setCover} bucket="website-images" folder="cars" accept={PHOTOS} maxFiles={1} />
                    <MediaPicker label={text.website.gallery} files={gallery} onChange={setGallery} bucket="website-images" folder="cars" accept={PHOTOS} maxFiles={12} />
                </div>
            </Panel>
            <Panel title={text.website.identity}>
                <div className="grid gap-4 sm:grid-cols-3">
                    <Input label={`${text.stock.brand} (${text.website.english})`} dir="ltr" required {...bind('brand')} />
                    {pair(text.stock.brand, 'brand_ar', 'brand_fr')}
                    <Input label={`${text.stock.model} (${text.website.english})`} dir="ltr" required {...bind('model')} />
                    {pair(text.stock.model, 'model_ar', 'model_fr')}
                    <Select label={text.website.origin} {...bind('origin')}>
                        {ORIGINS.map(value => (
                            <option key={value} value={value}>
                                {text.website.origins[value]}
                            </option>
                        ))}
                    </Select>
                    <Select label={text.website.category} {...bind('category')}>
                        {CATEGORIES.map(value => (
                            <option key={value} value={value}>
                                {text.website.categories[value]}
                            </option>
                        ))}
                    </Select>
                    <Input label={text.website.position} hint={text.website.positionHint} type="number" required {...bind('sort_order')} />
                    {!model && (
                        <Input
                            className="sm:col-span-3"
                            label={text.website.slug}
                            dir="ltr"
                            required
                            pattern="[a-z0-9\-]+"
                            value={newSlug}
                            onChange={event => setSlug(event.target.value)}
                        />
                    )}
                </div>
            </Panel>
            <Panel title={text.sales.price}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.website.priceFrom} type="number" min={1} required hint={priceHint('price_min')} {...bind('price_min')} />
                    <Input label={text.website.priceTo} type="number" min={1} hint={priceHint('price_max')} {...bind('price_max')} />
                </div>
            </Panel>
            <Panel title={text.website.details}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.website.yearFrom} type="number" required {...bind('year')} />
                    <Input label={text.website.yearTo} type="number" {...bind('end_year')} />
                    {pair(text.website.engine, 'engine', 'engine_fr')}
                    {pair(text.website.gearbox, 'transmission', 'transmission_fr')}
                    {pair(text.website.fuel, 'fuel_type', 'fuel_type_fr')}
                    <Input className="sm:col-span-2" label={text.website.seats} type="number" min={1} required {...bind('seats')} />
                    {longPair(text.website.description, 'description_ar', 'description_fr')}
                    {longPair(text.website.features, 'features', 'features_fr', text.website.onePerLine)}
                    {longPair(text.website.colors, 'colors', 'colors_fr', text.website.onePerLine)}
                </div>
            </Panel>
            <ErrorNote>{error}</ErrorNote>
            <div className="flex justify-end gap-2">
                <ButtonLink href="/website">{text.common.cancel}</ButtonLink>
                <Button type="submit" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            </div>
        </form>
    )
}
