'use client'

import { buttonClass, Dialog, Tabs, Textarea } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { buildMessage, MessageData, MessageKind, MessageLanguage } from '@/lib/messages'
import { whatsappLink } from '@/lib/phone'
import { useState } from 'react'

const LANGUAGE_KEY = 'message_language'

interface MessageComposerProps {
    phone: string | null
    data: MessageData
    kinds: readonly MessageKind[]
    initialKind: MessageKind
    onClose: () => void
    onOpened?: () => void
}

export default function MessageComposer({ phone, data, kinds, initialKind, onClose, onOpened }: MessageComposerProps) {
    const { text } = useText()
    const [kind, setKind] = useState(initialKind)
    const [language, setLanguage] = useState<MessageLanguage>(() =>
        localStorage.getItem(LANGUAGE_KEY) === 'fr' ? 'fr' : 'ar'
    )
    const [body, setBody] = useState(() => buildMessage(initialKind, language, data))
    const link = whatsappLink(phone, body)

    const choose = (nextKind: MessageKind, nextLanguage: MessageLanguage) => {
        setKind(nextKind)
        setLanguage(nextLanguage)
        localStorage.setItem(LANGUAGE_KEY, nextLanguage)
        setBody(buildMessage(nextKind, nextLanguage, data))
    }

    return (
        <Dialog
            title={text.message.title}
            onClose={onClose}
            footer={
                link ? (
                    <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass('whatsapp')}
                        onClick={() => {
                            onOpened?.()
                            onClose()
                        }}
                    >
                        {text.message.open}
                    </a>
                ) : (
                    <p className="text-sm text-danger">{text.common.noPhone}</p>
                )
            }
        >
            <div className="space-y-4">
                <Tabs
                    label={text.message.title}
                    value={kind}
                    onChange={next => choose(next, language)}
                    options={kinds.map(value => ({ value, label: text.message.kinds[value] }))}
                />
                <Tabs
                    label={text.nav.settings}
                    value={language}
                    onChange={next => choose(kind, next)}
                    options={[
                        { value: 'ar', label: text.message.arabic },
                        { value: 'fr', label: text.message.french },
                    ]}
                />
                <Textarea
                    label={text.message.text}
                    rows={8}
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                    value={body}
                    onChange={event => setBody(event.target.value)}
                />
            </div>
        </Dialog>
    )
}
