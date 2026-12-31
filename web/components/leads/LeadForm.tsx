'use client'

import { BackLink, Button, buttonClass, ErrorNote, Input, Panel, Select, SuggestInput, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { CAR_MODELS, modelsOf, WILAYAS } from '@/lib/car-options'
import { Lead } from '@/lib/leads'
import { LeadFields } from '@/lib/workflow-api'
import { FormEvent, useState } from 'react'

const SOURCES = ['dashboard', 'tiktok', 'facebook', 'instagram'] as const

const emptyFields: LeadFields = {
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    customer_wilaya: '',
    car_brand: '',
    car_model: '',
    car_budget: '',
    car_custom_budget: '',
    notes: '',
    source: 'dashboard',
}

const FIELD_NAMES = Object.keys(emptyFields) as (keyof LeadFields)[]

interface LeadFormProps {
    lead?: Lead
    onSave: (fields: LeadFields) => Promise<unknown>
    cancelHref: string
}

export default function LeadForm({ lead, onSave, cancelHref }: LeadFormProps) {
    const { text } = useText()
    const { busy, error, run } = useAction()
    const [fields, setFields] = useState<LeadFields>(() =>
        lead ? (Object.fromEntries(FIELD_NAMES.map(name => [name, lead[name]])) as LeadFields) : emptyFields
    )

    const bind = (name: keyof LeadFields) => ({
        value: fields[name] ?? '',
        onChange: (event: { target: { value: string } }) => setFields(current => ({ ...current, [name]: event.target.value })),
    })

    const save = (event: FormEvent) => {
        event.preventDefault()
        run(() => onSave(fields))
    }

    return (
        <form onSubmit={save} className="space-y-4">
            <Panel title={text.sales.client}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label={text.common.name} required {...bind('customer_name')} />
                    <Input label={text.common.phone} type="tel" dir="ltr" required {...bind('customer_phone')} />
                    <SuggestInput label={text.common.wilaya} options={WILAYAS} {...bind('customer_wilaya')} />
                    <Input label={text.common.email} type="email" dir="ltr" {...bind('customer_email')} />
                    {!lead && (
                        <Select label={text.leads.source} {...bind('source')}>
                            {SOURCES.map(source => (
                                <option key={source} value={source}>
                                    {text.leads.sources[source]}
                                </option>
                            ))}
                        </Select>
                    )}
                </div>
            </Panel>
            <Panel title={text.leads.wants}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <SuggestInput label={text.leads.brand} options={Object.keys(CAR_MODELS)} {...bind('car_brand')} />
                    <SuggestInput label={text.leads.model} options={modelsOf(fields.car_brand)} {...bind('car_model')} />
                    <Input label={text.leads.budget} {...bind('car_budget')} />
                    <Input label={text.leads.customBudget} dir="ltr" {...bind('car_custom_budget')} />
                    <Textarea className="sm:col-span-2" label={text.common.note} {...bind('notes')} />
                </div>
            </Panel>
            <ErrorNote>{error}</ErrorNote>
            <div className="flex justify-end gap-2">
                <BackLink parent={cancelHref} className={buttonClass()}>
                    {text.common.cancel}
                </BackLink>
                <Button type="submit" look="primary" disabled={busy}>
                    {busy ? text.common.saving : text.common.save}
                </Button>
            </div>
        </form>
    )
}
