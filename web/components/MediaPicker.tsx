'use client'

import { ErrorNote } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { processDocumentImage } from '@/lib/documentProcessor'
import { uploadFile, useSignedUrls } from '@/lib/storage'
import { clsx } from 'clsx'
import { FileText, Loader2, Scan, Upload, X } from 'lucide-react'
import { useState } from 'react'
import { useDropzone } from 'react-dropzone'

export interface ExtractedClientData {
    customerName?: string
    customerIdCard?: string
    passportNumber?: string
}

interface MediaPickerProps {
    files: string[]
    onChange: (urls: string[]) => void
    label: string
    bucket?: string
    folder?: string
    accept?: Record<string, string[]>
    maxFiles?: number
    documentType?: 'passport' | 'id_front' | 'id_back'
    onDataExtracted?: (data: ExtractedClientData) => void
}

const IMAGES_AND_PDF = {
    'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
    'application/pdf': ['.pdf'],
}

const isImage = (url: string) => /\.(jpe?g|gif|png|webp)$/i.test(url)

/** Uploads files as they are. Identity documents are also read, on this device, to fill in the form. */
export default function MediaPicker({
    files,
    onChange,
    label,
    bucket = 'shipping',
    folder = 'documents',
    accept = IMAGES_AND_PDF,
    maxFiles = 5,
    documentType,
    onDataExtracted,
}: MediaPickerProps) {
    const { text } = useText()
    const openable = useSignedUrls(files)
    const [busy, setBusy] = useState<'uploading' | 'reading' | null>(null)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const isFull = files.length >= maxFiles

    const readDocument = async (file: File) => {
        if (!documentType || !onDataExtracted || !file.type.startsWith('image/')) return
        setBusy('reading')
        const found = await processDocumentImage(file, documentType)
        const data: ExtractedClientData = {
            customerName: found.fullName || undefined,
            customerIdCard: found.nin || undefined,
            passportNumber: found.passportNumber || undefined,
        }
        const hasData = Object.values(data).some(Boolean)
        setMessage(hasData ? text.media.read : text.media.notRead)
        if (hasData) onDataExtracted(data)
    }

    const addFiles = async (added: File[]) => {
        setError('')
        setMessage('')
        setBusy('uploading')
        try {
            const urls = await Promise.all(added.map(file => uploadFile(file, bucket, folder)))
            onChange([...files, ...urls])
        } catch (cause) {
            setError(`${text.media.failed} ${cause instanceof Error ? cause.message : ''}`)
            setBusy(null)
            return
        }
        try {
            if (added[0]) await readDocument(added[0])
        } catch (cause) {
            // The file is saved; only reading it failed, so the fields are typed by hand.
            console.error('Could not read the document:', cause)
            setMessage(text.media.notRead)
        } finally {
            setBusy(null)
        }
    }

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDropAccepted: addFiles,
        onDropRejected: () => setError(text.media.rejected(maxFiles)),
        accept,
        maxFiles: maxFiles - files.length,
        disabled: !!busy || isFull,
    })
    const Icon = documentType ? Scan : Upload

    return (
        <div>
            <p className="mb-1.5 text-sm font-medium">{label}</p>
            <div className={clsx('grid gap-2', maxFiles === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4')}>
                {files.map(url => (
                    <div key={url} className="relative h-32 overflow-hidden rounded-md border border-line bg-raised">
                        <a href={openable(url)} target="_blank" rel="noopener noreferrer" className="grid h-full place-items-center">
                            {isImage(url) ? (
                                <img src={openable(url)} alt={label} className="h-full w-full object-contain" />
                            ) : (
                                <span className="flex items-center gap-2 text-sm">
                                    <FileText className="h-5 w-5" aria-hidden /> PDF
                                </span>
                            )}
                        </a>
                        <button
                            type="button"
                            aria-label={text.media.remove}
                            onClick={() => onChange(files.filter(file => file !== url))}
                            className="absolute end-1 top-1 grid h-9 w-9 place-items-center rounded-md bg-surface/95 text-danger"
                        >
                            <X className="h-4 w-4" aria-hidden />
                        </button>
                    </div>
                ))}
                {!isFull && (
                    <div
                        {...getRootProps()}
                        className={clsx(
                            'flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed p-3 text-center text-xs text-muted transition-colors',
                            isDragActive ? 'border-brand bg-brand-tint' : 'border-muted/60 hover:bg-raised'
                        )}
                    >
                        <input {...getInputProps()} aria-label={label} />
                        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Icon className="h-5 w-5" aria-hidden />}
                        {busy ? text.media[busy] : text.media.choose}
                    </div>
                )}
            </div>
            {busy === 'reading' && isFull && <p className="mt-1.5 text-xs text-muted">{text.media.reading}</p>}
            {message && <p className="mt-1.5 text-xs text-ok">{message}</p>}
            {error && <div className="mt-2"><ErrorNote>{error}</ErrorNote></div>}
        </div>
    )
}
