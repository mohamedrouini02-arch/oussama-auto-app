'use client'

import { Button, ErrorNote, Input, Panel, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { DEFAULT_FOLLOW_UP_DAYS, followUpDate, LeadOutcome } from '@/lib/leads'
import { logLeadOutcome } from '@/lib/workflow-api'
import { clsx } from 'clsx'
import { format } from 'date-fns'
import { useState } from 'react'

const OUTCOMES = ['no_answer', 'messaged', 'interested', 'confirmed', 'lost'] as const
export type ContactOutcome = (typeof OUTCOMES)[number]

const inputDate = (days: number) => format(followUpDate(days), 'yyyy-MM-dd')

interface OutcomeFormProps {
    orderId: number
    /** False once the car is reserved: confirming again would take the order a step back. */
    canConfirm: boolean
    /** Set by the parent when WhatsApp was opened, so only Save is left to press. */
    outcome: ContactOutcome | null
    onOutcomeChange: (outcome: ContactOutcome | null) => void
    onSaved: (outcome: LeadOutcome) => void
}

export default function OutcomeForm({ orderId, canConfirm, outcome, onOutcomeChange, onSaved }: OutcomeFormProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [note, setNote] = useState('')
    const [chosenDate, setChosenDate] = useState('')

    const defaultDays = outcome ? DEFAULT_FOLLOW_UP_DAYS[outcome] : undefined
    const nextDate = chosenDate || (defaultDays ? inputDate(defaultDays) : '')

    const save = async (result: LeadOutcome) => {
        const next = defaultDays && nextDate && result !== 'note' ? new Date(`${nextDate}T08:00:00`) : null
        const saved = await run(() => logLeadOutcome(orderId, result, note, next))
        if (!saved) return
        setNote('')
        setChosenDate('')
        onOutcomeChange(null)
        onSaved(result)
    }

    return (
        <Panel title={text.leads.result}>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {OUTCOMES.filter(value => canConfirm || value !== 'confirmed').map(value => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={outcome === value}
                            onClick={() => onOutcomeChange(outcome === value ? null : value)}
                            className={clsx(
                                'min-h-12 rounded-full px-3 text-sm font-medium transition duration-200 ease-glide active:scale-[0.97]',
                                outcome === value ? 'bg-ink text-page' : 'bg-field hover:bg-raised'
                            )}
                        >
                            {text.leads.outcomes[value]}
                        </button>
                    ))}
                </div>
                <Textarea
                    label={text.common.note}
                    placeholder={text.leads.notePlaceholder}
                    rows={2}
                    value={note}
                    onChange={event => setNote(event.target.value)}
                />
                {defaultDays && (
                    <Input
                        label={text.leads.nextContact}
                        type="date"
                        min={inputDate(0)}
                        value={nextDate}
                        onChange={event => setChosenDate(event.target.value)}
                    />
                )}
                <ErrorNote>{error}</ErrorNote>
                <div className="flex flex-wrap gap-2">
                    <Button look="primary" disabled={!outcome || busy} onClick={() => outcome && save(outcome)}>
                        {busy ? text.common.saving : text.leads.saveResult}
                    </Button>
                    {!outcome && note.trim() && (
                        <Button disabled={busy} onClick={() => save('note')}>
                            {text.leads.saveNote}
                        </Button>
                    )}
                </div>
            </div>
        </Panel>
    )
}
