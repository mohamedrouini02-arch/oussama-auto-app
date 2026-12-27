export const WEBSITE_URL = 'https://oussamaauto.com'

export const websiteCarUrl = (carId: string) => `${WEBSITE_URL}/inventory/${carId}`

export const trackingUrl = (reference: string) => `${WEBSITE_URL}/tracking?ref=${encodeURIComponent(reference)}`
