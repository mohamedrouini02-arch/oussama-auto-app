import type { SupabaseClient } from '@supabase/supabase-js'
import { Database } from '@/lib/database.types'
import { Lead, LeadOutcome, leadStatus, StockCar } from '@/lib/leads'
import { nextOrderNumber, Sale, SalePayment, SaleStage, Shipment, ShipmentStatus } from '@/lib/sales'
import { Buyer, buyerText } from '@/lib/stock'
import { supabase } from '@/lib/supabase'

export type ContactMessage = Database['public']['Tables']['contacts']['Row']
export type LeadActivity = Database['public']['Tables']['lead_activities']['Row']

// The hand-written table types make every insert and update resolve to `never`,
// so writes go through an untyped client and each function here types its result.
export const db = supabase as unknown as SupabaseClient

interface Result<T> {
    data: T | null
    error: { message: string } | null
}

export async function unwrap<T>(request: PromiseLike<Result<unknown>>): Promise<T> {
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

export type LeadFields = Pick<
    Lead,
    | 'customer_name'
    | 'customer_phone'
    | 'customer_email'
    | 'customer_wilaya'
    | 'car_brand'
    | 'car_model'
    | 'car_budget'
    | 'car_custom_budget'
    | 'notes'
    | 'source'
>

export const createLead = (fields: Partial<LeadFields>) =>
    unwrap<{ id: number }>(
        db
            .from('orders')
            .insert({ ...fields, reference_number: newReference(), status: 'pending' })
            .select('id')
            .single()
    )

export const createLeadFromMessage = (message: ContactMessage) =>
    createLead({
        customer_name: message.name,
        customer_phone: message.phone,
        customer_email: message.email,
        notes: message.message,
        source: 'website_message',
    })

export const updateLead = (id: number, fields: Partial<LeadFields>) =>
    unwrap<void>(db.from('orders').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id))

export const deleteLead = (id: number) => unwrap<void>(db.from('orders').delete().eq('id', id))

function newReference() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => alphabet[byte % alphabet.length])
    return `WA-${new Date().getFullYear()}-${code.join('')}`
}

// Stock -------------------------------------------------------------

export const fetchStock = () =>
    unwrap<StockCar[]>(db.from('car_inventory').select('*').order('created_at', { ascending: false }))

export const fetchCar = (id: string) => unwrap<StockCar | null>(db.from('car_inventory').select('*').eq('id', id).maybeSingle())

export const createCar = async (car: Partial<StockCar>) => {
    const { data } = await supabase.auth.getUser()
    return unwrap<{ id: string }>(
        db
            .from('car_inventory')
            .insert({ ...car, currency: 'DZD', status: 'available', added_by: data.user?.id })
            .select('id')
            .single()
    )
}

/** Fails when the row rules leave the car unchanged, instead of looking saved. */
export async function updateCar(id: string, changes: Partial<StockCar>) {
    const rows = await unwrap<{ id: string }[]>(
        db.from('car_inventory').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id).select('id')
    )
    if (rows.length === 0) throw new Error('Your account cannot change this car.')
}

export const deleteCar = (id: string) => unwrap<void>(db.from('car_inventory').delete().eq('id', id))

/** Reserves a car or marks it sold, for a lead or for a client outside the leads list. */
export async function assignCar(carId: string, status: 'reserved' | 'sold', client: { orderId: number } | { buyer: Buyer }) {
    const orderId = 'orderId' in client ? client.orderId : null
    await updateCar(carId, {
        status,
        assigned_to_order: orderId ? String(orderId) : null,
        assigned_to_buyer: 'buyer' in client ? buyerText(client.buyer) : null,
        sold_at: status === 'sold' ? new Date().toISOString() : null,
    })
    if (!orderId) return
    await unwrap(db.from('orders').update({ assigned_car_id: carId }).eq('id', orderId))
    await setOrderStatus(orderId, status === 'sold' ? 'bought' : 'reserved')
}

/** For a car that is already reserved: the client stays the same, and their order or sale file moves along. */
export async function markReservedCarSold(carId: string, saleId: string | null, orderId: number | null) {
    if (saleId) return setSaleStage(saleId, 'bought')
    await updateCar(carId, { status: 'sold', sold_at: new Date().toISOString() })
    if (orderId) await setOrderStatus(orderId, 'bought')
}

/** Frees the car and keeps any sale record: money history is never deleted here. The order is still confirmed. */
export async function releaseCar(carId: string, lead: Lead | null) {
    await updateCar(carId, { status: 'available', assigned_to_order: null, assigned_to_buyer: null, sold_at: null })
    if (!lead) return
    await unwrap(db.from('orders').update({ assigned_car_id: null }).eq('id', lead.id))
    if (['reserved', 'bought'].includes(leadStatus(lead))) await setOrderStatus(lead.id, 'confirmed')
}

export const fetchOpenSaleForCar = (carId: string) =>
    unwrap<Pick<Sale, 'id' | 'customer_name'> | null>(
        db
            .from('financial_transactions')
            .select('id, customer_name')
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

export type NewSale = Partial<Sale> & Pick<Sale, 'amount' | 'customer_name'>

/**
 * Creates the sale at the stage it has reached: a confirmed order, reserved once it has
 * a deposit or a stock car, bought when that car was already marked sold. The client's
 * order and the stock car follow.
 */
export async function createSale(sale: NewSale, isCarSold = false) {
    const created = await unwrap<Sale>(
        db
            .from('financial_transactions')
            .insert({
                ...sale,
                id: crypto.randomUUID(),
                type: 'Income',
                category: 'Car Sale',
                currency: 'DZD',
                description: `Car Sale - ${sale.customer_name}`,
            })
            .select()
            .single()
    )
    if (sale.related_car_id && sale.related_order_id) await assignCar(sale.related_car_id, 'reserved', { orderId: Number(sale.related_order_id) })
    const isReserved = !!sale.related_car_id || !!sale.paid_amount
    await setSaleStage(created.id, isCarSold ? 'bought' : isReserved ? 'reserved' : 'confirmed')
    return created
}

export const deleteTransaction = (id: string) => unwrap<void>(db.from('financial_transactions').delete().eq('id', id))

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

/** Everything that is not a car sale: office expenses and currency exchange. */
export const fetchOtherTransactions = () =>
    unwrap<Sale[]>(
        db
            .from('financial_transactions')
            .select('*')
            .neq('category', 'Car Sale')
            .order('transaction_date', { ascending: false })
    )

type TransactionFields = Partial<Sale> & Pick<Sale, 'category' | 'amount' | 'description' | 'transaction_date'>

export const saveExpense = (fields: TransactionFields, id?: string) => {
    const row = { ...fields, type: 'Expense', currency: 'DZD', payment_status: 'Paid', paid_amount: fields.amount }
    const table = db.from('financial_transactions')
    return unwrap<void>(id ? table.update(row).eq('id', id) : table.insert({ ...row, id: crypto.randomUUID() }))
}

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

export const saveExchangeRates = (rates: { dzdPerUsdt: number; krwPerUsdt: number }) =>
    unwrap<void>(
        db.from('settings').upsert(
            [
                { key: 'exchange_rate_dzd_usdt', value: String(rates.dzdPerUsdt) },
                { key: 'exchange_rate_usdt_krw', value: String(rates.krwPerUsdt) },
            ],
            { onConflict: 'key' }
        )
    )

// Counters in the menu ----------------------------------------------

async function count(request: PromiseLike<{ count: number | null; error: { message: string } | null }>) {
    const { count: rows, error } = await request
    if (error) throw new Error(error.message)
    return rows ?? 0
}

/** Same rule as leadGroup() === 'due'. */
export function fetchDueLeadCount() {
    const now = new Date().toISOString()
    return count(
        db
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .or(
                `and(status.eq.pending,or(next_follow_up_at.is.null,next_follow_up_at.lte."${now}")),` +
                    `and(status.eq.confirmed,next_follow_up_at.lte."${now}")`
            )
    )
}

export const fetchUnreadMessageCount = () =>
    count(db.from('contacts').select('id', { count: 'exact', head: true }).not('is_read', 'is', true))
