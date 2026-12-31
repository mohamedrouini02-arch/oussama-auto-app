'use client'

import { Badge, Button, buttonClass, Empty, ErrorNote, LoadState, Page, Panel, Tabs } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { keepNumbers } from '@/lib/bidi'
import { whatsappLink } from '@/lib/phone'
import { ContactMessage, createLeadFromMessage, fetchContactMessages, setMessageRead } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

export default function MessagesPage() {
    const { text, formatDate } = useText()
    const router = useRouter()
    const { busy, error: actionError, run } = useAction()
    const { data: messages, loading, error, reload } = useAsyncData(fetchContactMessages)
    const [filter, setFilter] = useKept<'unread' | 'all'>('messages.filter', 'all')

    const unread = (messages || []).filter(message => !message.is_read)
    const visible = filter === 'unread' ? unread : messages || []

    const toggleRead = (message: ContactMessage) =>
        run(async () => {
            await setMessageRead(message.id, !message.is_read)
            await reload()
        })

    const turnIntoLead = (message: ContactMessage) =>
        run(async () => {
            const { id } = await createLeadFromMessage(message)
            await setMessageRead(message.id, true)
            router.push(`/orders/details?id=${id}`)
        })

    return (
        <Page title={text.messages.title} subtitle={text.messages.subtitle} narrow>
            {!messages ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.messages.title}
                        value={filter}
                        onChange={setFilter}
                        options={[
                            { value: 'all', label: text.common.all, count: messages.length },
                            { value: 'unread', label: text.messages.unread, count: unread.length },
                        ]}
                    />
                    <ErrorNote>{actionError}</ErrorNote>
                    {visible.length === 0 && (
                        <Panel flush>
                            <Empty>{text.messages.empty}</Empty>
                        </Panel>
                    )}
                    {visible.map(message => {
                        const whatsapp = whatsappLink(message.phone)
                        return (
                            <Panel key={message.id}>
                                <div className="flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <h2 dir="auto" className="font-semibold">
                                            {message.name}
                                        </h2>
                                        <p className="text-sm break-words text-muted">
                                            <bdi>{message.phone}</bdi> <bdi>{message.email}</bdi>
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted">
                                        {formatDate(message.created_at)}
                                        {!message.is_read && <Badge tone="brand">{text.messages.unread}</Badge>}
                                    </div>
                                </div>
                                <p dir="auto" className="mt-3 text-sm whitespace-pre-line">
                                    {keepNumbers(message.message)}
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {whatsapp && (
                                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClass('whatsapp', true)}>
                                            {text.common.whatsapp}
                                        </a>
                                    )}
                                    {message.phone && (
                                        <Button small disabled={busy} onClick={() => turnIntoLead(message)}>
                                            {text.messages.toLead}
                                        </Button>
                                    )}
                                    <Button small look="quiet" disabled={busy} onClick={() => toggleRead(message)}>
                                        {message.is_read ? text.messages.markUnread : text.messages.markRead}
                                    </Button>
                                </div>
                            </Panel>
                        )
                    })}
                </div>
            )}
        </Page>
    )
}
