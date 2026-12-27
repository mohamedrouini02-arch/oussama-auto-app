import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Customer files are stored in private buckets. Database rows keep the original
// storage URL as a stable reference; it must be signed before it is shown or shared.
const PRIVATE_BUCKETS = ['documents', 'shipping', 'customer-uploads']

const DAY = 24 * 60 * 60
/** Links shown in the app or sent in a message. */
export const SHARE_LINK_SECONDS = 7 * DAY
/** Links printed inside a shipping PDF, which is opened over a longer period. */
export const PDF_LINK_SECONDS = 30 * DAY

/** Reads the photo lists saved over time as arrays, JSON, Postgres arrays or comma-separated text. */
export function parseStoredUrls(raw: string[] | string | null | undefined): string[] {
    if (!raw) return []
    const text = Array.isArray(raw) ? raw.join(',') : raw
    return text.match(/https?:\/\/[^\s",\\[\]{}]+/g) ?? []
}

function privateObject(url: string): { bucket: string; path: string } | null {
    const match = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/([^?]+)/)
    if (!match || !PRIVATE_BUCKETS.includes(match[1])) return null
    return { bucket: match[1], path: decodeURIComponent(match[2]) }
}

/** Maps each stored URL to one that opens. Public URLs map to themselves. */
export async function signUrls(
    urls: (string | null | undefined)[],
    expiresIn = SHARE_LINK_SECONDS
): Promise<Record<string, string>> {
    const signed: Record<string, string> = {}
    const pathsByBucket: Record<string, Record<string, string>> = {}

    for (const url of urls) {
        if (!url) continue
        const object = privateObject(url)
        if (object) (pathsByBucket[object.bucket] ??= {})[object.path] = url
        else signed[url] = url
    }

    await Promise.all(Object.entries(pathsByBucket).map(async ([bucket, urlByPath]) => {
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrls(Object.keys(urlByPath), expiresIn)
        if (error) {
            console.error(`Could not open files in ${bucket}:`, error)
            return
        }
        for (const item of data) {
            if (item.path && item.signedUrl) signed[urlByPath[item.path]] = item.signedUrl
        }
    }))

    return signed
}

const FILE_FIELDS = ['pdf_url', 'passport_photo_url', 'id_card_url', 'id_card_back_url'] as const

/** Copies rows with their file links signed. For display only: never save the result. */
export async function signRecords<T extends object>(rows: T[], expiresIn = SHARE_LINK_SECONDS): Promise<T[]> {
    const records = rows as Record<string, any>[]
    const signed = await signUrls(
        records.flatMap(row => [
            ...FILE_FIELDS.map(field => row[field]),
            ...parseStoredUrls(row.vehicle_photos_urls)
        ]),
        expiresIn
    )
    return records.map(row => {
        const copy = { ...row }
        for (const field of FILE_FIELDS) {
            if (copy[field]) copy[field] = signed[copy[field]] ?? null
        }
        if ('vehicle_photos_urls' in copy) {
            copy.vehicle_photos_urls = parseStoredUrls(copy.vehicle_photos_urls)
                .map(url => signed[url])
                .filter(Boolean)
        }
        return copy as T
    })
}

export async function signRecord<T extends object>(row: T, expiresIn = SHARE_LINK_SECONDS): Promise<T> {
    return (await signRecords([row], expiresIn))[0]
}

/** Returns a lookup from stored URL to openable URL; undefined until it is ready. */
export function useSignedUrls(urls: string[]): (url: string) => string | undefined {
    const [signed, setSigned] = useState<Record<string, string>>({})
    const key = urls.join(',')

    useEffect(() => {
        let active = true
        signUrls(key ? key.split(',') : []).then(result => {
            if (active) setSigned(result)
        })
        return () => { active = false }
    }, [key])

    return url => signed[url]
}

/** Uploads a file under a new name and returns the URL to store. */
export async function uploadFile(file: File, bucket: string, folder: string): Promise<string> {
    const path = `${folder}/${crypto.randomUUID()}.${file.name.split('.').pop()}`
    const { error } = await supabase.storage.from(bucket).upload(path, file)
    if (error) throw new Error(error.message)
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
