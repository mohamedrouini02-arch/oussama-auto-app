'use client'

import LanguageToggle from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button, ErrorNote, Input, LoadState, Page, Panel } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { ExchangeRates } from '@/lib/sales'
import { fetchExchangeRates, saveExchangeRates } from '@/lib/workflow-api'
import { FormEvent, useState } from 'react'

export default function SettingsPage() {
    const { text } = useText()
    const { data: rates, loading, error, reload } = useAsyncData(fetchExchangeRates)

    return (
        <Page title={text.settings.title} narrow>
            <div className="space-y-3">
                <Panel title={text.settings.language}>
                    <LanguageToggle />
                </Panel>
                <Panel title={text.settings.theme}>
                    <ThemeToggle />
                </Panel>
                {rates ? <RatesForm rates={rates} /> : <LoadState loading={loading} error={error} onRetry={reload} />}
            </div>
        </Page>
    )
}

function RatesForm({ rates }: { rates: ExchangeRates }) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [dzd, setDzd] = useState(String(rates.dzdPerUsdt || ''))
    const [krw, setKrw] = useState(String(rates.krwPerUsdt || ''))
    const [saved, setSaved] = useState(false)

    const save = async (event: FormEvent) => {
        event.preventDefault()
        setSaved(false)
        setSaved(await run(() => saveExchangeRates({ dzdPerUsdt: Number(dzd), krwPerUsdt: Number(krw) })))
    }

    return (
        <Panel title={text.settings.rates}>
            <form onSubmit={save} className="space-y-3">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={<bdi>1 USDT = DZD</bdi>} type="number" step="any" min={1} required value={dzd} onChange={event => setDzd(event.target.value)} />
                    <Input label={<bdi>1 USDT = KRW</bdi>} type="number" step="any" min={1} required value={krw} onChange={event => setKrw(event.target.value)} />
                </div>
                <ErrorNote>{error}</ErrorNote>
                <div className="flex items-center gap-3">
                    <Button type="submit" look="primary" disabled={busy}>
                        {busy ? text.common.saving : text.common.save}
                    </Button>
                    {saved && (
                        <span role="status" className="text-sm text-ok">
                            {text.settings.saved}
                        </span>
                    )}
                </div>
            </form>
        </Panel>
    )
}
