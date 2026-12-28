'use client'

import SaleForm from '@/components/sales/SaleForm'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { ensureShippingForm } from '@/lib/shipping-forms'
import { fetchSale, fetchShipments, updateSale } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

function EditSale({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const id = query.get('id') || ''
    const detailsHref = `/sales/details?id=${id}`
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sale, shipments] = await Promise.all([fetchSale(id), fetchShipments()])
        return { sale, shipments }
    }, [id])
    const sale = data?.sale

    return (
        <Page title={text.sales.edit} back={{ href: detailsHref, label: text.common.back }}>
            {sale ? (
                <SaleForm
                    sale={sale}
                    isNew={false}
                    shipments={data.shipments}
                    cancelHref={detailsHref}
                    onSave={async fields => {
                        await updateSale(id, fields)
                        await ensureShippingForm({ ...sale, ...fields }).catch(cause => console.error('Shipping form not created:', cause))
                        router.push(detailsHref)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(EditSale)
