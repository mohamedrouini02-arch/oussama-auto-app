'use client'

import { supabase } from '@/lib/supabase'
import { SHARE_LINK_SECONDS } from '@/lib/storage'
import { FileText } from 'lucide-react'
import { useEffect, useState } from 'react'

const TYPE_LABELS: Record<string, string> = {
    passport: 'Passport',
    id_card: 'ID card',
    residence: 'Residence certificate',
    license: 'Driving licence',
    other: 'Other document'
}

interface UploadedFile {
    id: number
    label: string
    fileName: string
    url: string | null
}

/** Files the customer uploaded on the website for this order. */
export default function OrderDocuments({ reference }: { reference: string }) {
    const [files, setFiles] = useState<UploadedFile[]>([])

    useEffect(() => {
        let active = true

        async function load() {
            const { data, error } = await (supabase.from('documents') as any)
                .select('id, document_type, document_data, file_paths')
                .eq('reference_number', reference)
                .order('created_at', { ascending: false })
            if (error) {
                console.error('Error fetching customer documents:', error)
                return
            }

            const rows = (data as any[]).filter(row => row.file_paths?.[0])
            if (rows.length === 0) return

            const { data: links } = await supabase.storage
                .from('customer-uploads')
                .createSignedUrls(rows.map(row => row.file_paths[0]), SHARE_LINK_SECONDS)
            if (!active) return

            setFiles(rows.map((row, index) => ({
                id: row.id,
                label: TYPE_LABELS[row.document_type] ?? row.document_type,
                fileName: row.document_data?.file_name ?? '',
                url: links?.[index]?.signedUrl || null
            })))
        }

        load()
        return () => { active = false }
    }, [reference])

    if (files.length === 0) return null

    return (
        <div className="mb-8 bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2 dark:text-white">
                <FileText className="w-5 h-5 text-gray-400" />
                Documents from the website
            </h2>
            <ul className="space-y-2">
                {files.map(file => (
                    <li key={file.id} className="flex items-center justify-between gap-4 text-sm">
                        <span className="dark:text-white">
                            {file.label} <span className="text-gray-500 dark:text-gray-400">{file.fileName}</span>
                        </span>
                        {file.url
                            ? <a href={file.url} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">View</a>
                            : <span className="text-gray-400">File not found</span>}
                    </li>
                ))}
            </ul>
        </div>
    )
}
