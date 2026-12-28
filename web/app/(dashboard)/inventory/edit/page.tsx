'use client'

import CarForm from '@/components/stock/CarForm'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { fetchCar, updateCar } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

function EditCar({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const id = query.get('id') || ''
    const detailsHref = `/inventory/details?id=${id}`
    const { data: car, loading, error, reload } = useAsyncData(() => fetchCar(id), [id])

    return (
        <Page title={text.stock.edit} back={{ href: detailsHref, label: text.common.back }}>
            {car ? (
                <CarForm
                    car={car}
                    cancelHref={detailsHref}
                    onSave={async changes => {
                        await updateCar(id, changes)
                        router.push(detailsHref)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(EditCar)
