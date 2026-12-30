/**
 * In a right-to-left sentence the browser and WhatsApp reorder the pieces of a number:
 * "48 000 كم" reads "000 48", and "2024-2027" reads "2027-2024".
 */
const LTR = '\u2066'
const END = '\u2069'

const SPACE = '[ \\u00a0\\u202f]'
const PHONE = `(?:\\+\\d{1,3}${SPACE}?|0)\\d{2,3}(?:${SPACE}\\d{2,3}){2,4}`
const GROUPED = `\\d{1,3}(?:${SPACE}\\d{3})+(?!\\d)`
const PLAIN = '\\d+(?:[.,:]\\d+)*'
const VALUE = `(?:${PHONE}|${GROUPED}|\\+?${PLAIN})`
const UNIT = `(?:${SPACE}?(?:%|(?:km|cc|DA|DZD|USDT|USD|KRW)\\b))?`
/** Digits inside a reference or a model name, such as WA-2026-123 or K5, or inside a link are left alone. */
const NUMBER = new RegExp(`(^|[^\\w/=-])(${VALUE}(?:[-–—/]${VALUE})*${UNIT})`, 'g')

/** A price or distance belongs to the Arabic word after it, not to the Latin car name before it. */
const ARABIC_UNIT = /^[ \u00a0\u202f]?(?:مليون|ملايين|ألف|الف|كم|كلم|كيلو|دج|دينار|سنتيم|وون|يوم|أيام|شهر|أشهر|(?:و|إلى|الى|حتى)[ \u00a0]?\d)/
const ARABIC = /[\u0600-\u06ff]/

const isArabic = (text: string) => ARABIC.test(text)

/** Keeps each number of an Arabic text in one piece and in reading order. Other texts come back unchanged. */
export function keepNumbers(text: string): string {
    if (!isArabic(text)) return text
    return text.replace(NUMBER, (match, before: string, number: string, offset: number) => {
        const isPlain = /^\d+(?:[.,:]\d+)*$/.test(number)
        if (isPlain && !ARABIC_UNIT.test(text.slice(offset + match.length))) return match
        return before + LTR + number.replace(/[ \u202f]/g, '\u00a0') + END
    })
}
