'use client'

import { Button, Dialog, ErrorNote } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { ReactNode, useState } from 'react'

interface ConfirmButtonProps {
    label: string
    question: string
    onConfirm: () => Promise<unknown>
    look?: 'plain' | 'primary' | 'quiet' | 'danger'
    small?: boolean
    disabled?: boolean
    icon?: ReactNode
}

/** A button that asks before it acts, and keeps the dialog open if the action fails. */
export default function ConfirmButton({ label, question, onConfirm, look = 'danger', small, disabled, icon }: ConfirmButtonProps) {
    const { text } = useText()
    const [open, setOpen] = useState(false)
    const { busy, error, run } = useAction()

    return (
        <>
            <Button look={look} small={small} disabled={disabled} onClick={() => setOpen(true)}>
                {icon}
                {label}
            </Button>
            {open && (
                <Dialog
                    title={label}
                    onClose={() => setOpen(false)}
                    footer={
                        <>
                            <Button onClick={() => setOpen(false)}>{text.common.cancel}</Button>
                            <Button
                                look={look === 'danger' ? 'danger' : 'primary'}
                                disabled={busy}
                                onClick={async () => (await run(onConfirm)) && setOpen(false)}
                            >
                                {busy ? text.common.saving : label}
                            </Button>
                        </>
                    }
                >
                    <div className="space-y-3">
                        <p className="text-sm">{question}</p>
                        <ErrorNote>{error}</ErrorNote>
                    </div>
                </Dialog>
            )}
        </>
    )
}
