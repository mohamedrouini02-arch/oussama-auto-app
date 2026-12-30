/** International digits for wa.me links. Local Algerian numbers get the 213 prefix. */
export function whatsappNumber(phone: string | null | undefined): string | null {
    let digits = (phone || '').replace(/\D/g, '')
    if (digits.startsWith('00')) digits = digits.slice(2)
    if (digits.startsWith('2130')) digits = '213' + digits.slice(4)
    if (digits.startsWith('0')) digits = '213' + digits.slice(1)
    else if (/^[567]\d{8}$/.test(digits)) digits = '213' + digits
    return digits.length >= 10 ? digits : null
}

export function whatsappLink(phone: string | null | undefined, text = ''): string | null {
    const number = whatsappNumber(phone)
    if (!number) return null
    return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/** Opens WhatsApp's own list of contacts and groups to choose from. */
export const whatsappChooserLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

/** Same client written as 0550..., 550... or +213550... */
export const isSamePhone = (a: string | null | undefined, b: string | null | undefined) => {
    const first = whatsappNumber(a)
    return !!first && first === whatsappNumber(b)
}
