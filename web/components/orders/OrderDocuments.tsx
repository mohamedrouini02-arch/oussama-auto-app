'use client'

import { ErrorNote, Panel } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { SHARE_LINK_SECONDS } from '@/lib/storage'
import { db, unwrap } from '@/lib/workflow-api'

interface DocumentRow {
    id: number
    document_type: string
    document_data: { file_name?: string } | null
    file_paths: string[] | null
}

async function fetchFiles(reference: string) {
    const rows = await unwrap<DocumentRow[]>(
        db
            .from('documents')
            .select('id, document_type, document_data, file_paths')
            .eq('reference_number', reference)
            .order('created_at', { ascending: false })
    )
    const files = rows.flatMap(row => (row.file_paths?.[0] ? [{ ...row, path: row.file_paths[0] }] : []))
    if (files.length === 0) return []
    const { data: links, error } = await db.storage
        .from('customer-uploads')
        .createSignedUrls(files.map(file => file.path), SHARE_LINK_SECONDS)
    if (error) throw new Error(error.message)
    return files.map((file, index) => ({ ...file, url: links[index]?.signedUrl || null }))
}

/** Files the customer uploaded on the website for this order. Hidden when there are none. */
export default function OrderDocuments({ reference }: { reference: string }) {
    const { text } = useText()
    const { data: files, error } = useAsyncData(() => fetchFiles(reference), [reference])

    if (error) return <ErrorNote>{text.files.failed}</ErrorNote>
    if (!files || files.length === 0) return null

    return (
        <Panel title={text.files.title} flush>
            <ul className="divide-y divide-line">
                {files.map(file => (
                    <li key={file.id} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2 text-sm sm:px-5">
                        <span className="min-w-0">
                            {text.files.types[file.document_type] ?? file.document_type}{' '}
                            <bdi className="break-all text-muted">{file.document_data?.file_name}</bdi>
                        </span>
                        {file.url ? (
                            <a href={file.url} target="_blank" rel="noopener noreferrer" className="shrink-0 font-medium text-brand-text hover:underline">
                                {text.common.view}
                            </a>
                        ) : (
                            <span className="shrink-0 text-muted">{text.files.gone}</span>
                        )}
                    </li>
                ))}
            </ul>
        </Panel>
    )
}
