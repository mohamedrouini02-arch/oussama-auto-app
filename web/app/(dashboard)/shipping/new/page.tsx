'use client'

import ShippingFormEditor from '@/components/shipping/ShippingFormEditor'
import { ButtonLink, LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { Sale } from '@/lib/sales'
import { findShippingFormByVin, saveShippingForm, shippingFieldsFromSale } from '@/lib/shipping-forms'
import { fetchSale } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

function NewShippingForm({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const saleId = query.get('transaction_id')
    const [existingId, setExistingId] = useState<number | null>(null)

    const { data, loading, error, reload } = useAsyncData(async () => {
        const sale = saleId ? await fetchSale(saleId) : null
        const formId = sale?.car_vin ? await findShippingFormByVin(sale.car_vin) : null
        if (formId) router.replace(`/shipping/details?id=${formId}`)
        return { fields: shippingFieldsFromSale(sale ?? ({} as Sale)), formId }
    }, [saleId])

    return (
        <Page title={text.forms.new} back={{ href: '/shipping', label: text.forms.title }}>
            {data && !data.formId ? (
                <ShippingFormEditor
                    initial={data.fields}
                    cancelHref={saleId ? `/sales/details?id=${saleId}` : '/shipping'}
                    notice={
                        existingId && (
                            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-warn-tint px-4 py-3 text-sm text-warn">
                                {text.forms.exists}
                                <ButtonLink small href={`/shipping/details?id=${existingId}`}>
                                    {text.forms.openExisting}
                                </ButtonLink>
                            </div>
                        )
                    }
                    onSave={async fields => {
                        const duplicate = await findShippingFormByVin(fields.vin_number)
                        setExistingId(duplicate)
                        if (duplicate) return
                        const id = await saveShippingForm(fields)
                        router.push(`/shipping/details?id=${id}`)
                    }}
                />
            ) : (
                <LoadState loading={loading || !!data} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(NewShippingForm)
