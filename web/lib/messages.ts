import { COMPANY } from '@/lib/company'
import { StockCar } from '@/lib/leads'
import { trackingUrl, websiteCarUrl } from '@/lib/website'

export type MessageLanguage = 'ar' | 'fr'

export const LEAD_MESSAGES = ['first', 'follow_up', 'last_try'] as const
export const SALE_MESSAGES = ['documents', 'payment', 'bought', 'shipped', 'customs', 'ready'] as const
export type MessageKind = (typeof LEAD_MESSAGES)[number] | (typeof SALE_MESSAGES)[number]

export interface MessageData {
    name?: string | null
    car?: string | null
    reference?: string | null
    remaining?: number
    vin?: string | null
    eta?: string | null
}

/** Commas in Arabic: with spaces, WhatsApp shows "48 000" as "000 48". */
const grouped = (amount = 0, language: MessageLanguage) =>
    language === 'ar' ? amount.toLocaleString('en-US') : amount.toLocaleString('fr-FR').replace(/\s/g, ' ')

const AR: Record<MessageKind, (d: MessageData) => string> = {
    first: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nوصلنا طلبك على سيارة ${d.car || ''}${d.reference ? ` (رقم ${d.reference})` : ''}.\nهل مازلت مهتما؟ أعطنا اللون والسنة والعداد المطلوب ونرسل لك السيارات المتوفرة في كوريا.${d.reference ? `\nتابع طلبك هنا: ${trackingUrl(d.reference)}` : ''}`,
    follow_up: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nنتابع معك بخصوص سيارة ${d.car || ''}. هل قررت، أو تحتاج معلومات أخرى عن السعر أو الشحن؟`,
    last_try: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nلم نتلق ردك بخصوص سيارة ${d.car || ''}. إذا مازلت مهتما أجبنا هنا، وإلا سنغلق الطلب. شكرا لك.`,
    documents: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nلإكمال ملف سيارتك ${d.car || ''} نحتاج منك صورة واضحة لبطاقة التعريف من الوجهين أو جواز السفر، مع العنوان والرمز البريدي.`,
    payment: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nتذكير بخصوص سيارتك ${d.car || ''}: المبلغ المتبقي هو ${grouped(d.remaining, 'ar')} دج. متى يناسبك الدفع؟`,
    bought: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nمبروك، تم شراء سيارتك ${d.car || ''} في كوريا.${d.vin ? `\nرقم الهيكل: ${d.vin}` : ''}\nنعلمك عند شحنها.`,
    shipped: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nسيارتك ${d.car || ''} في الطريق إلى الجزائر.${d.eta ? `\nالوصول المتوقع: ${d.eta}` : ''}`,
    customs: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nوصلت سيارتك ${d.car || ''} إلى الميناء. يمكنك بدء إجراءات الجمركة، ونحن نرسل لك الوثائق اللازمة.`,
    ready: d => `السلام عليكم ${d.name || ''}، معك OUSSAMA AUTO.\nسيارتك ${d.car || ''} جاهزة للاستلام. متى يمكنك القدوم؟\nموقع المكتب: ${COMPANY.officeMap}`,
}

const FR: Record<MessageKind, (d: MessageData) => string> = {
    first: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nNous avons bien reçu votre demande pour ${d.car || ''}${d.reference ? ` (n° ${d.reference})` : ''}.\nÊtes-vous toujours intéressé(e) ? Dites-nous la couleur, l'année et le kilométrage souhaités et nous vous envoyons les voitures disponibles en Corée.${d.reference ? `\nSuivez votre demande ici : ${trackingUrl(d.reference)}` : ''}`,
    follow_up: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nNous revenons vers vous pour ${d.car || ''}. Avez-vous pris votre décision, ou souhaitez-vous plus d'informations sur le prix ou le transport ?`,
    last_try: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nNous n'avons pas eu votre réponse pour ${d.car || ''}. Si vous êtes toujours intéressé(e), répondez-nous ici, sinon nous clôturons la demande. Merci.`,
    documents: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nPour compléter le dossier de votre ${d.car || ''}, envoyez-nous une photo claire de votre carte d'identité recto verso ou de votre passeport, avec votre adresse et votre code postal.`,
    payment: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nRappel pour votre ${d.car || ''} : il reste ${grouped(d.remaining, 'fr')} DA à régler. Quand souhaitez-vous effectuer le paiement ?`,
    bought: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nFélicitations, votre ${d.car || ''} est achetée en Corée.${d.vin ? `\nN° de châssis : ${d.vin}` : ''}\nNous vous prévenons dès son embarquement.`,
    shipped: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nVotre ${d.car || ''} est en route vers l'Algérie.${d.eta ? `\nArrivée prévue : ${d.eta}` : ''}`,
    customs: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nVotre ${d.car || ''} est arrivée au port. Vous pouvez commencer le dédouanement, nous vous envoyons les documents nécessaires.`,
    ready: d => `Bonjour ${d.name || ''}, ici OUSSAMA AUTO.\nVotre ${d.car || ''} est prête à être récupérée. Quand pouvez-vous passer ?\nAdresse du bureau : ${COMPANY.officeMap}`,
}

export function buildMessage(kind: MessageKind, language: MessageLanguage, data: MessageData) {
    const trimmed = { ...data, name: data.name?.trim(), car: data.car?.trim() }
    return (language === 'ar' ? AR : FR)[kind](trimmed).replace(/ +/g, ' ').replace(/ ([،,])/g, '$1')
}

const LANGUAGE_KEY = 'message_language'

/** The language last used for a client message, kept on this device. */
export const savedMessageLanguage = (): MessageLanguage => (localStorage.getItem(LANGUAGE_KEY) === 'fr' ? 'fr' : 'ar')
export const saveMessageLanguage = (language: MessageLanguage) => localStorage.setItem(LANGUAGE_KEY, language)

/** Presents one stock car. Details that are not filled in are left out. */
export function buildCarMessage(car: StockCar, language: MessageLanguage) {
    const isArabic = language === 'ar'
    const line = (arabic: string, french: string, value: string | number | null | undefined) =>
        value ? `${isArabic ? arabic : french}: ${value}` : ''
    const currency = car.currency && car.currency !== 'DZD' ? car.currency : isArabic ? 'دج' : 'DA'

    return [
        isArabic ? 'السلام عليكم، معك OUSSAMA AUTO.\nهذه سيارة متوفرة قد تناسبك:' : 'Bonjour, ici OUSSAMA AUTO.\nVoici une voiture disponible qui peut vous convenir :',
        '',
        `${car.brand} ${car.model} ${car.trim || ''} ${car.year}`.replace(/ +/g, ' '),
        line('العداد', 'Kilométrage', car.mileage && `${grouped(car.mileage, language)} ${isArabic ? 'كم' : 'km'}`),
        line('اللون', 'Couleur', car.color),
        line('السعر', 'Prix', car.selling_price && `${grouped(car.selling_price, language)} ${currency}`),
        '',
        isArabic ? `الصور والتفاصيل: ${websiteCarUrl(car.id)}` : `Photos et détails : ${websiteCarUrl(car.id)}`,
    ]
        .filter((text, index, lines) => text || lines[index - 1])
        .join('\n')
}
