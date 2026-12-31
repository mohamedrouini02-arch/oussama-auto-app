'use client'

import ShippingFormEditor from '@/components/shipping/ShippingFormEditor'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useBack } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { fetchShippingForm, saveShippingForm } from '@/lib/shipping-forms'

function EditShippingForm({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const goBack = useBack()
    const id = Number(query.get('id'))
    const detailsHref = `/shipping/details?id=${id}`
    const { data, loading, error, reload } = useAsyncData(async () => {
        const form = await fetchShippingForm(id)
        if (!form) return null
        const { id: _id, created_at: _createdAt, pdf_url: _pdf, added_by: _addedBy, ...fields } = form
        return fields
    }, [id])

    return (
        <Page title={text.forms.edit} back={detailsHref}>
            {data ? (
                <ShippingFormEditor
                    initial={data}
                    cancelHref={detailsHref}
                    onSave={async fields => {
                        await saveShippingForm(fields, id)
                        goBack(detailsHref)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(EditShippingForm)
