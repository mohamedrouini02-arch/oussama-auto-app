'use client'

import { Badge, Button, ButtonLink, Page } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { Printer } from 'lucide-react'
import { ReactNode } from 'react'

interface PaperPageProps {
    title: string
    back: string
    /** Other papers of the same file. Switching between them does not add a step to Back. */
    links?: { href: string; label: string }[]
    /** Labels of the details that print empty, and where to fill them in. */
    blanks?: { labels: string[]; href: string }
    children: ReactNode
}

/** A printable sheet with its toolbar. Only the sheet reaches the printer. */
export default function PaperPage({ title, back, links = [], blanks, children }: PaperPageProps) {
    const { text } = useText()
    return (
        <>
            <div className="print:hidden">
                <Page
                    title={title}
                    subtitle={text.paper.editHint}
                    back={back}
                    actions={
                        <>
                            {links.map(link => (
                                <ButtonLink key={link.href} href={link.href} replace>
                                    {link.label}
                                </ButtonLink>
                            ))}
                            <Button look="primary" onClick={() => window.print()}>
                                <Printer className="h-4 w-4" aria-hidden />
                                {text.paper.print}
                            </Button>
                        </>
                    }
                >
                    {blanks && blanks.labels.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 rounded-md bg-warn-tint px-4 py-3 text-sm text-warn">
                            <span>{text.paper.blank}:</span>
                            {blanks.labels.map(label => (
                                <Badge key={label} tone="warn">
                                    {label}
                                </Badge>
                            ))}
                            <ButtonLink small href={blanks.href} className="ms-auto">
                                {text.paper.fill}
                            </ButtonLink>
                        </div>
                    )}
                </Page>
            </div>
            {/* The page above leaves room for the phone menu; the sheet starts right under it. */}
            <div className="-mt-24 overflow-x-auto px-4 pb-28 sm:px-6 lg:-mt-8 lg:px-8 lg:pb-12 print:m-0 print:overflow-visible print:p-0">
                {children}
            </div>
        </>
    )
}
