import type { SupabaseClient } from '@supabase/supabase-js'
import { Database } from '@/lib/database.types'
import { Lead, LeadOutcome, StockCar } from '@/lib/leads'
import { nextOrderNumber, Sale, SalePayment, SaleStage, Shipment, ShipmentStatus } from '@/lib/sales'
import { supabase } from '@/lib/supabase'

export type ContactMessage = Database['public']['Tables']['contacts']['Row']
export type LeadActivity = Database['public']['Tables']['lead_activities']['Row']

// The hand-written table types make every insert and update resolve to `never`,
// so writes go through an untyped client and each function here types its result.
const db = supabase as unknown as SupabaseClient

interface Result<T> {
    data: T | null
    error: { message: string } | null
}

async function unwrap<T>(request: PromiseLike<Result<unknown>>): Promise<T> {
    const { data, error } = await request
    if (error) throw new Error(error.message)
    return data as T
}

// Leads -------------------------------------------------------------

export const fetchLeads = () =>
    unwrap<Lead[]>(db.from('orders').select('*').order('created_at', { ascending: false }))

export const fetchLead = (id: number) => unwrap<Lead | null>(db.from('orders').select('*').eq('id', id).maybeSingle())

export const fetchLeadActivities = (orderId: number) =>
    unwrap<LeadActivity[]>(
        db.from('lead_activities').select('*').eq('order_id', orderId).order('created_at', { ascending: false })
    )

export const logLeadOutcome = (orderId: number, outcome: LeadOutcome, note = '', nextFollowUp: Date | null = null) =>
    unwrap<void>(
        db.rpc('log_lead_outcome', {
            p_order_id: orderId,
            p_outcome: outcome,
            p_note: note,
            p_next_follow_up_at: nextFollowUp?.toISOString() ?? null,
        })
    )

export const setOrderStatus = (orderId: number, status: string) =>
    unwrap<void>(db.rpc('set_order_status', { p_order_id: orderId, p_status: status }))

export const createLeadFromMessage = (message: ContactMessage) =>
    unwrap<{ id: number }>(
        db
            .from('orders')
            .insert({
                reference_number: newReference(),
                customer_name: message.name,
                customer_phone: message.phone,
                customer_email: message.email,
                notes: message.message,
                source: 'website_message',
                status: 'pending',
            })
            .select('id')
            .single()
    )

function newReference() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => alphabet[byte % alphabet.length])
    return `WA-${new Date().getFullYear()}-${code.join('')}`
}

// Stock -------------------------------------------------------------

export const fetchStock = () =>
    unwrap<StockCar[]>(db.from('car_inventory').select('*').order('created_at', { ascending: false }))

export async function reserveCar(carId: string, orderId: number) {
    await unwrap(
        db.from('car_inventory').update({ assigned_to_order: String(orderId), status: 'reserved' }).eq('id', carId)
    )
    await unwrap(db.from('orders').update({ assigned_car_id: carId }).eq('id', orderId))
}

/** Frees the car and keeps any sale record: money history is never deleted here. */
export async function releaseCar(carId: string, orderId: string | null) {
    await unwrap(db.from('car_inventory').update({ assigned_to_order: null, status: 'available' }).eq('id', carId))
    if (orderId) await unwrap(db.from('orders').update({ assigned_car_id: null }).eq('id', orderId))
}

export const fetchOpenSaleForCar = (carId: string) =>
    unwrap<{ id: string } | null>(
        db
            .from('financial_transactions')
            .select('id')
            .eq('category', 'Car Sale')
            .eq('related_car_id', carId)
            .or('stage.is.null,stage.neq.cancelled')
            .limit(1)
            .maybeSingle()
    )

// Sales -------------------------------------------------------------

export const fetchSales = () =>
    unwrap<Sale[]>(
        db
            .from('financial_transactions')
            .select('*')
            .eq('category', 'Car Sale')
            .order('transaction_date', { ascending: false })
    )

export const fetchSale = (id: string) =>
    unwrap<Sale | null>(
        db.from('financial_transactions').select('*').eq('id', id).eq('category', 'Car Sale').maybeSingle()
    )

export const fetchSaleForOrder = (orderId: number) =>
    unwrap<{ id: string } | null>(
        db
            .from('financial_transactions')
            .select('id')
            .eq('category', 'Car Sale')
            .eq('related_order_id', String(orderId))
            .limit(1)
            .maybeSingle()
    )

export async function fetchNextOrderNumber() {
    const rows = await unwrap<{ order_number: string | null }[]>(db.from('financial_transactions').select('order_number'))
    return nextOrderNumber(rows.map(row => row.order_number))
}

export const updateSale = (id: string, changes: Partial<Sale>) =>
    unwrap<void>(db.from('financial_transactions').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id))

export const setSaleStage = (id: string, stage: SaleStage) =>
    unwrap<void>(db.rpc('set_sale_stage', { p_transaction_id: id, p_stage: stage }))

export const fetchPayments = (saleId: string) =>
    unwrap<SalePayment[]>(
        db
            .from('sale_payments')
            .select('*')
            .eq('transaction_id', saleId)
            .order('paid_at', { ascending: false })
            .order('created_at', { ascending: false })
    )

export interface NewPayment {
    amount: number
    paidAt: string
    method: string
    note: string
}

export const recordPayment = (saleId: string, payment: NewPayment) =>
    unwrap<number>(
        db.rpc('record_sale_payment', {
            p_transaction_id: saleId,
            p_amount: payment.amount,
            p_paid_at: payment.paidAt,
            p_method: payment.method,
            p_note: payment.note,
        })
    )

// Shipments ---------------------------------------------------------

export const fetchShipments = () =>
    unwrap<Shipment[]>(db.from('shipment_batches').select('*').order('created_at', { ascending: false }))

export const createShipment = (name: string) =>
    unwrap<Shipment>(db.from('shipment_batches').insert({ name: name.trim() }).select().single())

export const updateShipment = (id: string, changes: Partial<Shipment>) =>
    unwrap<void>(db.from('shipment_batches').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id))

/** Sales point to their shipment by name, so a rename has to reach them too. */
export async function renameShipment(shipment: Shipment, name: string) {
    await updateShipment(shipment.id, { name: name.trim() })
    await unwrap(
        db.from('financial_transactions').update({ batch_name: name.trim() }).eq('batch_name', shipment.name)
    )
}

export const setShipmentStatus = (id: string, status: ShipmentStatus) =>
    unwrap<number>(db.rpc('set_shipment_status', { p_batch_id: id, p_status: status }))

// Website messages --------------------------------------------------

export const fetchContactMessages = () =>
    unwrap<ContactMessage[]>(db.from('contacts').select('*').order('created_at', { ascending: false }))

export const setMessageRead = (id: string, isRead: boolean) =>
    unwrap<void>(db.from('contacts').update({ is_read: isRead }).eq('id', id))

// Settings ----------------------------------------------------------

export async function fetchExchangeRates() {
    const rows = await unwrap<{ key: string; value: string }[]>(
        db.from('settings').select('key, value').in('key', ['exchange_rate_dzd_usdt', 'exchange_rate_usdt_krw'])
    )
    const rate = (key: string) => Number(rows.find(row => row.key === key)?.value) || 0
    return { dzdPerUsdt: rate('exchange_rate_dzd_usdt'), krwPerUsdt: rate('exchange_rate_usdt_krw') }
}
