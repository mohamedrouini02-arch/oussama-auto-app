'use client'

import { Button, ErrorNote, Input, LoadState, Panel, Textarea } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { fetchTexts, saveTexts, SectionTexts, TEXT_SECTIONS, TextSection } from '@/lib/website-content'
import { FormEvent, useState } from 'react'

export default function TextsEditor() {
    const { data, loading, error, reload } = useAsyncData(fetchTexts)
    if (!data) return <LoadState loading={loading} error={error} onRetry={reload} />
    return (Object.keys(TEXT_SECTIONS) as TextSection[]).map(section => (
        <SectionForm key={section} section={section} saved={data[section] || {}} />
    ))
}

function SectionForm({ section, saved }: { section: TextSection; saved: SectionTexts }) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [values, setValues] = useState(saved)
    const [done, setDone] = useState(false)
    const { translated, single } = TEXT_SECTIONS[section]

    const bind = (name: string) => ({
        value: values[name] || '',
        onChange: (event: { target: { value: string } }) => {
            setDone(false)
            setValues(current => ({ ...current, [name]: event.target.value }))
        },
    })

    const save = async (event: FormEvent) => {
        event.preventDefault()
        setDone(await run(() => saveTexts(section, values)))
    }

    return (
        <Panel title={text.website.sections[section]}>
            <form onSubmit={save} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    {single.map(name => (
                        <Input key={name} label={text.website.fields[name]} dir="ltr" {...bind(name)} />
                    ))}
                    {translated.flatMap(name => [
                        <Textarea
                            key={`${name}_ar`}
                            label={`${text.website.fields[name]} (${text.website.arabic})`}
                            dir="rtl"
                            rows={2}
                            {...bind(`${name}_ar`)}
                        />,
                        <Textarea
                            key={`${name}_fr`}
                            label={`${text.website.fields[name]} (${text.website.french})`}
                            dir="ltr"
                            rows={2}
                            {...bind(`${name}_fr`)}
                        />,
                    ])}
                </div>
                <ErrorNote>{error}</ErrorNote>
                <div className="flex items-center gap-3">
                    <Button type="submit" look="primary" disabled={busy}>
                        {busy ? text.common.saving : text.common.save}
                    </Button>
                    {done && (
                        <span role="status" className="text-sm text-ok">
                            {text.settings.saved}
                        </span>
                    )}
                </div>
            </form>
        </Panel>
    )
}
