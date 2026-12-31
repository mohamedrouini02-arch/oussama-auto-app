'use client'

import SaleForm from '@/components/sales/SaleForm'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useBack } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { ensureShippingForm } from '@/lib/shipping-forms'
import { fetchSale, fetchShipments, updateSale } from '@/lib/workflow-api'

function EditSale({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const goBack = useBack()
    const id = query.get('id') || ''
    const detailsHref = `/sales/details?id=${id}`
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sale, shipments] = await Promise.all([fetchSale(id), fetchShipments()])
        return { sale, shipments }
    }, [id])
    const sale = data?.sale

    return (
        <Page title={text.sales.edit} back={detailsHref}>
            {sale ? (
                <SaleForm
                    sale={sale}
                    isNew={false}
                    shipments={data.shipments}
                    cancelHref={detailsHref}
                    onSave={async fields => {
                        await updateSale(id, fields)
                        await ensureShippingForm({ ...sale, ...fields }).catch(cause => console.error('Shipping form not created:', cause))
                        goBack(detailsHref)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(EditSale)
