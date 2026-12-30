import { createClient } from 'npm:@supabase/supabase-js@2'

/**
 * Copies car photos and videos from the shared Drive folder to the stock.
 * GET ?file=<id> streams a Drive file; POST { path } returns a signed upload address.
 * Both need an unexpired pass (x-import-pass) that names that file or path.
 */
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const refuse = (error: string, status: number) => Response.json({ error }, { status })

async function readPass(request: Request) {
    const token = request.headers.get('x-import-pass') ?? ''
    if (!UUID.test(token)) return null
    const { data } = await db
        .from('drive_import_passes')
        .select('file_ids, upload_paths')
        .eq('token', token)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle()
    return data as { file_ids: string[]; upload_paths: string[] } | null
}

async function streamDriveFile(id: string, range: string | null) {
    const address = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`
    const answer = await fetch(address, { headers: range ? { range } : {} })
    // Drive answers with a web page when a file is private, missing or over its download limit.
    if (!answer.ok || answer.headers.get('content-type')?.startsWith('text/html')) {
        await answer.body?.cancel()
        return refuse(`Drive did not give the file (${answer.status})`, 502)
    }
    const headers = new Headers()
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
        const value = answer.headers.get(name)
        if (value) headers.set(name, value)
    }
    return new Response(answer.body, { status: answer.status, headers })
}

Deno.serve(async request => {
    const pass = await readPass(request)
    if (!pass) return refuse('No valid pass', 401)

    if (request.method === 'GET') {
        const file = new URL(request.url).searchParams.get('file') ?? ''
        return pass.file_ids.includes(file) ? streamDriveFile(file, request.headers.get('range')) : refuse('File not in this pass', 403)
    }
    if (request.method === 'POST') {
        const { path } = await request.json().catch(() => ({}))
        if (!pass.upload_paths.includes(path)) return refuse('Path not in this pass', 403)
        const { data, error } = await db.storage.from('car-media').createSignedUploadUrl(path, { upsert: true })
        return error ? refuse(error.message, 500) : Response.json({ url: data.signedUrl })
    }
    return refuse('Method not allowed', 405)
})
