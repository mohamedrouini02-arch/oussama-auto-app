'use client'

import { Badge, ButtonLink, Empty, FilterSelect, LoadState, Page, Panel, SearchBox, Tabs } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { fetchShippingForms, isCompleted, ShippingForm } from '@/lib/shipping-forms'
import { Plus } from 'lucide-react'
import Link from 'next/link'

const NO_CARRIER = '-'
type StatusFilter = 'all' | 'pending' | 'completed'

const searchable = (form: ShippingForm) =>
    [
        form.name,
        form.phone,
        form.email,
        form.address,
        form.vehicle_model,
        form.vin_number,
        form.passport_number,
        form.id_card_number,
        form.zip_number,
        form.shipping_provider,
        form.notes,
    ]
        .join(' ')
        .toLowerCase()

const distinct = (values: (string | null)[]) => [...new Set(values.map(value => value?.trim()).filter((value): value is string => !!value))].sort()

export default function ShippingFormsPage() {
    const { text, formatDate } = useText()
    const { data: forms, loading, error, reload } = useAsyncData(fetchShippingForms)
    const [status, setStatus] = useKept<StatusFilter>('forms.status', 'all')
    const [carrier, setCarrier] = useKept('forms.carrier', '')
    const [month, setMonth] = useKept('forms.month', '')
    const [search, setSearch] = useKept('forms.search', '')

    const matchesStatus = (form: ShippingForm, value: StatusFilter) => value === 'all' || isCompleted(form) === (value === 'completed')
    const filtered = (forms || []).filter(
        form =>
            (!carrier || (carrier === NO_CARRIER ? !form.shipping_provider?.trim() : form.shipping_provider?.trim() === carrier)) &&
            (!month || form.shipment_month === month) &&
            searchable(form).includes(search.toLowerCase().trim())
    )
    const visible = filtered.filter(form => matchesStatus(form, status))

    return (
        <Page
            title={text.forms.title}
            actions={
                <ButtonLink href="/shipping/new" look="primary">
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.forms.new}
                </ButtonLink>
            }
        >
            {!forms ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.forms.status}
                        value={status}
                        onChange={setStatus}
                        options={(['all', 'pending', 'completed'] as const).map(value => ({
                            value,
                            label: value === 'all' ? text.common.all : text.forms[value],
                            count: filtered.filter(form => matchesStatus(form, value)).length,
                        }))}
                    />
                    <div className="flex flex-wrap gap-2">
                        <SearchBox value={search} onChange={setSearch} />
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                            <FilterSelect label={text.forms.allCarriers} value={carrier} onChange={event => setCarrier(event.target.value)}>
                                <option value="">{text.forms.allCarriers}</option>
                                {distinct(forms.map(form => form.shipping_provider)).map(name => (
                                    <option key={name}>{name}</option>
                                ))}
                                <option value={NO_CARRIER}>{text.forms.noCarrier}</option>
                            </FilterSelect>
                            <FilterSelect label={text.forms.month} value={month} onChange={event => setMonth(event.target.value)}>
                                <option value="">{text.forms.month}</option>
                                {distinct(forms.map(form => form.shipment_month))
                                    .reverse()
                                    .map(value => (
                                        <option key={value}>{value}</option>
                                    ))}
                            </FilterSelect>
                        </div>
                    </div>
                    <Panel flush>
                        {visible.length === 0 ? (
                            <Empty>{text.forms.empty}</Empty>
                        ) : (
                            <ul className="divide-y divide-line">
                                {visible.map(form => (
                                    <li key={form.id}>
                                        <Link
                                            href={`/shipping/details?id=${form.id}`}
                                            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors hover:bg-raised sm:grid-cols-[1.2fr_1.2fr_1fr_auto] sm:px-6"
                                        >
                                            <span className="min-w-0">
                                                <span dir="auto" className="block truncate font-medium">
                                                    {form.name}
                                                </span>
                                                <bdi className="text-xs text-muted">{form.phone}</bdi>
                                            </span>
                                            <span className="col-start-1 min-w-0 text-sm sm:col-start-auto">
                                                <span className="block truncate">{form.vehicle_model}</span>
                                                <bdi className="block truncate text-xs text-muted">{form.vin_number}</bdi>
                                            </span>
                                            <span className="col-start-1 text-xs text-muted sm:col-start-auto">
                                                {[form.shipping_provider, form.shipment_month || formatDate(form.created_at)].filter(Boolean).join(', ')}
                                            </span>
                                            <span className="col-start-2 row-start-1 sm:col-start-4">
                                                <Badge tone={isCompleted(form) ? 'ok' : 'warn'}>{isCompleted(form) ? text.forms.completed : text.forms.pending}</Badge>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>
            )}
        </Page>
    )
}
