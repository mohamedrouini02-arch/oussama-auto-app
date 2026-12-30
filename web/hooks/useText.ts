import { useLanguage } from '@/context/LanguageContext'
import { uiText } from '@/lib/i18n/ui'

/** Text, dates and number format of the redesigned screens, in the chosen language. */
export function useText() {
    const { language, dir } = useLanguage()
    const text = uiText[language]
    const locale = language === 'ar' ? 'ar-DZ-u-nu-latn' : 'en-GB'

    const formatDate = (value: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions) =>
        value ? new Date(value).toLocaleDateString(locale, options ?? { day: 'numeric', month: 'short', year: 'numeric' }) : ''

    const formatKm = (value: number) => `${value.toLocaleString('en-US')} ${language === 'ar' ? 'كم' : 'km'}`

    return { text, language, dir, formatDate, formatKm }
}
