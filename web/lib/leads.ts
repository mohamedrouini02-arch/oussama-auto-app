import { keepNumbers } from '@/lib/bidi'
import { Database } from '@/lib/database.types'

export type Lead = Database['public']['Tables']['orders']['Row']
export type StockCar = Database['public']['Tables']['car_inventory']['Row']

export type LeadOutcome = 'messaged' | 'no_answer' | 'interested' | 'confirmed' | 'lost' | 'reopened' | 'note'

/** Days until the next follow-up when the user does not pick a date. */
export const DEFAULT_FOLLOW_UP_DAYS: Partial<Record<LeadOutcome, number>> = {
    messaged: 2,
    no_answer: 1,
    interested: 3,
    confirmed: 3,
}

export type LeadGroup = 'due' | 'waiting' | 'confirmed' | 'reserved' | 'active' | 'delivered' | 'lost'

export const leadStatus = (lead: Pick<Lead, 'status'>) => (lead.status || 'pending').toLowerCase()

const isFollowUpInFuture = (lead: Pick<Lead, 'next_follow_up_at'>, now: Date) =>
    !!lead.next_follow_up_at && new Date(lead.next_follow_up_at) > now

/**
 * A pending lead is due until someone sets a later follow-up date. A confirmed
 * one is only due when its follow-up date has passed.
 */
export function leadGroup(lead: Pick<Lead, 'status' | 'next_follow_up_at'>, now = new Date()): LeadGroup {
    switch (leadStatus(lead)) {
        case 'pending':
            return isFollowUpInFuture(lead, now) ? 'waiting' : 'due'
        case 'confirmed':
            return lead.next_follow_up_at && !isFollowUpInFuture(lead, now) ? 'due' : 'confirmed'
        case 'reserved':
            return 'reserved'
        case 'delivered':
            return 'delivered'
        case 'cancelled':
            return 'lost'
        default:
            return 'active'
    }
}

/** Promised follow-ups first (oldest promise first), then new leads, newest first. */
export function compareDueLeads(a: Lead, b: Lead) {
    if (a.next_follow_up_at && b.next_follow_up_at) return a.next_follow_up_at.localeCompare(b.next_follow_up_at)
    if (a.next_follow_up_at) return -1
    if (b.next_follow_up_at) return 1
    return (b.created_at || '').localeCompare(a.created_at || '')
}

export const dueLeads = (leads: Lead[], now = new Date()) =>
    leads.filter(lead => leadGroup(lead, now) === 'due').sort(compareDueLeads)

/** Morning of the day that is `days` from now, so it is due when the day starts. */
export function followUpDate(days: number, now = new Date()) {
    const date = new Date(now)
    date.setDate(date.getDate() + days)
    date.setHours(8, 0, 0, 0)
    return date
}

export function daysSince(date: string | null, now = new Date()) {
    if (!date) return 0
    return Math.max(0, Math.floor((now.getTime() - new Date(date).getTime()) / 86_400_000))
}

/** Website budgets are saved as "3,000,000 - 4,000,000 دج". */
export function leadBudget(lead: Pick<Lead, 'car_budget' | 'car_custom_budget'>) {
    const custom = lead.car_custom_budget?.trim()
    if (custom) return /\d$/.test(custom) ? `${custom} DZD` : keepNumbers(custom)
    return keepNumbers((lead.car_budget?.trim() || '').replace(/(\d) - (\d)/g, '$1-$2'))
}

export const leadCar = (lead: Pick<Lead, 'car_brand' | 'car_model'>) =>
    [lead.car_brand, lead.car_model].filter(Boolean).join(' ')

/** Spellings clients and staff use, in Arabic and Latin letters, for each model we sell. */
const MODEL_SPELLINGS: Record<string, string[]> = {
    arkana: ['arkana', 'xm3', 'أركانا', 'اركانا', 'اركانة'],
    morning: ['morning', 'picanto', 'مورنينغ', 'مورنينج', 'بيكانتو'],
    spark: ['spark', 'سبارك'],
    seltos: ['seltos', 'سيلتوس', 'سلتوس'],
    sportage: ['sportage', 'سبورتاج'],
    sorento: ['sorento', 'سورينتو'],
    tucson: ['tucson', 'توسان', 'توكسون'],
    kona: ['kona', 'كونا'],
    elantra: ['elantra', 'avante', 'إلنترا', 'النترا', 'أفانتي'],
    accent: ['accent', 'أكسنت', 'اكسنت'],
    casper: ['casper', 'كاسبر'],
    venue: ['venue', 'فينيو'],
    qm6: ['qm6', 'koleos', 'كوليوس'],
    k3: ['k3', 'cerato', 'سيراتو'],
    k5: ['k5', 'optima', 'أوبتيما'],
}

function modelKey(text: string): string | null {
    const lower = text.toLowerCase()
    for (const [key, spellings] of Object.entries(MODEL_SPELLINGS)) {
        if (spellings.some(spelling => lower.includes(spelling))) return key
    }
    return null
}

/** Notes are read too: clients often write the real model there. */
export function isSameModel(lead: Pick<Lead, 'car_model' | 'notes'>, car: Pick<StockCar, 'model'>) {
    const wanted = modelKey(lead.car_model || '') || modelKey(lead.notes || '')
    return !!wanted && wanted === modelKey(car.model)
}

export const isAvailable = (car: Pick<StockCar, 'status'>) => car.status?.toLowerCase() === 'available'
