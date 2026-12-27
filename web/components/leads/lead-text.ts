import { Lead } from '@/lib/leads'
import { UiText } from '@/lib/i18n/ui'

/** "website:tiktok" becomes "Website, TikTok". Unknown words are shown as they are. */
export function sourceName(source: string | null, text: UiText) {
    if (!source) return ''
    const names: Record<string, string> = text.leads.sources
    return source
        .split(':')
        .filter(Boolean)
        .map(part => names[part.toLowerCase()] ?? part)
        .join(', ')
}

/** Orders use the sale stages plus "pending". */
export function statusName(status: Lead['status'], text: UiText) {
    const names: Record<string, string> = text.stage
    const key = (status || 'pending').toLowerCase()
    return names[key] ?? key
}
