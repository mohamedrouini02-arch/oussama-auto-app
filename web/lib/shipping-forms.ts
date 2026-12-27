import type { SupabaseClient } from '@supabase/supabase-js'
import { Database } from '@/lib/database.types'
import { generateShippingPDF } from '@/lib/pdfGenerator'
import { Sale } from '@/lib/sales'
import { parseStoredUrls } from '@/lib/storage'
import { supabase } from '@/lib/supabase'

export type ShippingForm = Database['public']['Tables']['shipping_forms']['Row']
export type ShippingFormFields = Omit<ShippingForm, 'id' | 'created_at' | 'pdf_url' | 'added_by'>

const db = supabase as unknown as SupabaseClient
const table = () => db.from('shipping_forms')

function check(error: { message: string } | null) {
    if (error) throw new Error(error.message)
}

export const isCompleted = (form: Pick<ShippingForm, 'status'>) => form.status?.toLowerCase() === 'completed'

export async function fetchShippingForms() {
    const { data, error } = await table().select('*').order('created_at', { ascending: false })
    check(error)
    return data as ShippingForm[]
}

export async function fetchShippingForm(id: number) {
    const { data, error } = await table().select('*').eq('id', id).maybeSingle()
    check(error)
    return data as ShippingForm | null
}

export async function findShippingFormByVin(vin: string) {
    const { data, error } = await table().select('id').eq('vin_number', vin).limit(1)
    check(error)
    return (data as { id: number }[])[0]?.id ?? null
}

export async function setShippingFormStatus(id: number, status: 'pending' | 'completed') {
    const { error } = await table().update({ status }).eq('id', id)
    check(error)
}

export async function deleteShippingForm(id: number) {
    const { error } = await table().delete().eq('id', id)
    check(error)
}

/** Every save renews the PDF, so it always matches the form. Returns the form's id. */
export async function saveShippingForm(fields: ShippingFormFields, id?: number): Promise<number> {
    const pdf = await generateShippingPDF({ ...fields, created_at: new Date().toISOString() })
    const path = `shipping_form_${crypto.randomUUID()}.pdf`
    const upload = await supabase.storage.from('shipping').upload(path, pdf, { contentType: 'application/pdf' })
    check(upload.error)

    const row = { ...fields, pdf_url: supabase.storage.from('shipping').getPublicUrl(path).data.publicUrl }
    const { data, error } = await (id ? table().update(row).eq('id', id) : table().insert(row)).select('id').single()
    check(error)
    return (data as { id: number }).id
}

export const shippingFieldsFromSale = (sale: Sale): ShippingFormFields => ({
    name: sale.customer_name || '',
    phone: sale.customer_phone || '',
    email: sale.customer_email || '',
    address: sale.customer_address || '',
    passport_number: sale.passport_number || '',
    id_card_number: sale.customer_id_card,
    code_postal: sale.customer_postal_code || '',
    zip_number: '',
    vehicle_model: [sale.car_brand, sale.car_model, sale.car_trim].filter(Boolean).join(' '),
    vin_number: sale.car_vin || '',
    notes: '',
    passport_photo_url: sale.passport_photo_url,
    id_card_url: sale.id_card_url,
    id_card_back_url: sale.id_card_back_url,
    vehicle_photos_urls: parseStoredUrls(sale.vehicle_photos_urls).join(','),
    status: 'completed',
    shipping_provider: null,
    shipment_month: new Date().toISOString().slice(0, 7),
})

/** Creates the shipping form of a sold car once the client and the VIN are known, one form per VIN. */
export async function ensureShippingForm(sale: Sale) {
    if (!sale.car_vin || !sale.customer_name || !sale.customer_phone) return
    if (await findShippingFormByVin(sale.car_vin)) return
    await saveShippingForm(shippingFieldsFromSale(sale))
}

/** Text to paste to a shipping company. Pass a form whose links are already signed. */
export function shippingFormText(form: ShippingForm) {
    const line = (label: string, value: string | null | undefined) => (value ? [`${label}: ${value}`] : [])
    return [
        '*Shipping details, OUSSAMA AUTO*',
        ...line('Name', form.name),
        ...line('Phone', form.phone),
        ...line('Email', form.email),
        ...line('Address', form.address),
        ...line('Postal code', form.code_postal),
        ...line('City', form.zip_number),
        ...line('Passport', form.passport_number),
        ...line('ID card', form.id_card_number),
        '',
        ...line('Model', form.vehicle_model),
        ...line('VIN', form.vin_number),
        ...line('Notes', form.notes),
        '',
        ...line('PDF', form.pdf_url),
        ...line('Passport photo', form.passport_photo_url),
        ...line('ID card front', form.id_card_url),
        ...line('ID card back', form.id_card_back_url),
        ...parseStoredUrls(form.vehicle_photos_urls).map((url, index) => `Photo ${index + 1}: ${url}`),
    ].join('\n')
}
