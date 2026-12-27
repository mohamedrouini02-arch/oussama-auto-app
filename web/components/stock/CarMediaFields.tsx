'use client'

import { ErrorNote } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { uploadFile } from '@/lib/storage'
import { ImagePlus, Loader2, Video, X } from 'lucide-react'
import { ChangeEvent, ComponentType, useState } from 'react'

interface CarMediaFieldsProps {
    photos: string[]
    onPhotosChange: (photos: string[]) => void
    video: string
    onVideoChange: (video: string) => void
}

const upload = (file: File) => uploadFile(file, 'car-media', 'stock')

/** The first photo is the cover: it is what clients see in the website list. */
export default function CarMediaFields({ photos, onPhotosChange, video, onVideoChange }: CarMediaFieldsProps) {
    const { text } = useText()
    const { error, run } = useAction()
    const [uploading, setUploading] = useState<'photos' | 'video' | null>(null)

    const addFiles = async (event: ChangeEvent<HTMLInputElement>, kind: 'photos' | 'video') => {
        const files = Array.from(event.target.files || [])
        event.target.value = ''
        if (files.length === 0) return
        setUploading(kind)
        await run(async () => {
            const urls = await Promise.all(files.map(upload))
            if (kind === 'photos') onPhotosChange([...photos, ...urls])
            else onVideoChange(urls[0])
        })
        setUploading(null)
    }

    const picker = (kind: 'photos' | 'video', label: string, Icon: ComponentType<{ className?: string }>) => (
        <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-muted/60 p-2 text-center text-xs text-muted focus-within:outline-2 focus-within:outline-brand hover:bg-raised">
            {uploading === kind ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
            {uploading === kind ? text.stock.uploading : label}
            <input
                type="file"
                className="sr-only"
                accept={kind === 'photos' ? 'image/*' : 'video/*'}
                multiple={kind === 'photos'}
                disabled={!!uploading}
                onChange={event => addFiles(event, kind)}
            />
        </label>
    )

    const removeButton = (onClick: () => void) => (
        <button
            type="button"
            aria-label={text.media.remove}
            onClick={onClick}
            className="absolute end-1 top-1 grid h-9 w-9 place-items-center rounded-md bg-surface/95 text-danger"
        >
            <X className="h-4 w-4" aria-hidden />
        </button>
    )

    return (
        <div className="space-y-3">
            <p className="text-sm text-muted">{text.stock.coverHint}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {photos.map((photo, index) => (
                    <div key={photo} className="relative">
                        <img
                            src={photo}
                            alt={`${text.stock.photos} ${index + 1}`}
                            className={`aspect-[4/5] w-full rounded-md object-cover ${index === 0 ? 'ring-2 ring-brand' : ''}`}
                        />
                        {removeButton(() => onPhotosChange(photos.filter(other => other !== photo)))}
                        {index === 0 ? (
                            <span className="absolute start-1 bottom-1 rounded-sm bg-brand px-2 py-1 text-xs font-medium text-[#17191c]">{text.stock.cover}</span>
                        ) : (
                            <button
                                type="button"
                                onClick={() => onPhotosChange([photo, ...photos.filter(other => other !== photo)])}
                                className="absolute inset-x-1 bottom-1 min-h-9 rounded-md bg-surface/95 px-2 text-xs font-medium"
                            >
                                {text.stock.makeCover}
                            </button>
                        )}
                    </div>
                ))}
                {picker('photos', text.stock.addPhotos, ImagePlus)}
                {video ? (
                    <div className="relative">
                        <video src={video} controls preload="metadata" className="aspect-[4/5] w-full rounded-md bg-asphalt object-contain" />
                        {removeButton(() => onVideoChange(''))}
                    </div>
                ) : (
                    picker('video', text.stock.addVideo, Video)
                )}
            </div>
            <ErrorNote>{error}</ErrorNote>
        </div>
    )
}
