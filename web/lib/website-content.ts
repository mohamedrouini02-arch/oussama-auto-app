import { WEBSITE_URL } from '@/lib/website'
import { db, unwrap } from '@/lib/workflow-api'

/** A model customers can order, shown on the website's models page. */
export interface WebsiteModel {
    id: string
    slug: string
    brand: string
    brand_ar: string
    brand_fr: string
    model: string
    model_ar: string
    model_fr: string
    year: number
    end_year: number | null
    description_ar: string
    description_fr: string
    price_min: number
    price_max: number
    image: string
    images: string[] | null
    engine: string
    engine_fr: string
    transmission: string
    transmission_fr: string
    fuel_type: string
    fuel_type_fr: string
    seats: number
    features: string[] | null
    features_fr: string[] | null
    colors: string[] | null
    colors_fr: string[] | null
    category: string
    is_popular: boolean
    origin: string
    is_active: boolean
    sort_order: number | null
}

export const ORIGINS = ['korean', 'chinese'] as const
export const CATEGORIES = ['city', 'suv', 'sedan', 'hatchback'] as const

export const fetchModels = () =>
    unwrap<WebsiteModel[]>(
        db.from('website_cars').select('*').order('sort_order').order('created_at', { ascending: false })
    )

export const fetchModel = (id: string) =>
    unwrap<WebsiteModel | null>(db.from('website_cars').select('*').eq('id', id).maybeSingle())

export const saveModel = (fields: Partial<WebsiteModel>, id?: string) =>
    unwrap<void>(id ? db.from('website_cars').update(fields).eq('id', id) : db.from('website_cars').insert(fields))

export const deleteModel = (id: string) => unwrap<void>(db.from('website_cars').delete().eq('id', id))

export const modelSlug = (brand: string, model: string) =>
    `${brand}-${model}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

// The first photos ship with the website itself and are saved as a path on it.
export const websiteImageUrl = (image: string) =>
    /^https?:/.test(image) ? image : `${WEBSITE_URL}/${image.replace(/^\//, '')}`
export const storedImage = (url: string) => (url.startsWith(`${WEBSITE_URL}/`) ? url.slice(WEBSITE_URL.length) : url)

// Texts -------------------------------------------------------------

export type TextSection = 'hero' | 'about' | 'contact'
export type SectionTexts = Record<string, string>

/** Fields with two languages are saved as name_ar and name_fr. */
export const TEXT_SECTIONS: Record<TextSection, { translated: string[]; single: string[] }> = {
    hero: { translated: ['badge', 'title1', 'title2', 'subtitle'], single: [] },
    about: { translated: ['story', 'vision', 'mission'], single: [] },
    contact: { translated: ['address'], single: ['phone', 'phone2', 'whatsapp', 'email'] },
}

export async function fetchTexts() {
    const rows = await unwrap<{ section: TextSection; content: SectionTexts }[]>(
        db.from('website_content').select('section, content')
    )
    return Object.fromEntries(rows.map(row => [row.section, row.content])) as Partial<Record<TextSection, SectionTexts>>
}

export const saveTexts = (section: TextSection, content: SectionTexts) =>
    unwrap<void>(db.from('website_content').upsert({ section, content }, { onConflict: 'section' }))
