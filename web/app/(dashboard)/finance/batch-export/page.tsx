'use client'

import ManifestTemplate from '@/components/finance/ManifestTemplate'
import PaperPage from '@/components/paper/PaperPage'
import { Empty, LoadState, Page, Panel } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { saleStage } from '@/lib/sales'
import { signRecords } from '@/lib/storage'
import { fetchSales } from '@/lib/workflow-api'

async function loadManifest(shipment: string) {
    const sales = (await fetchSales()).filter(sale => sale.batch_name === shipment && saleStage(sale) !== 'cancelled')
    return signRecords(sales.reverse())
}

export default withQuery(({ query }) => {
    const { text } = useText()
    const shipment = query.get('batch') || ''
    const { data: sales, loading, error, reload } = useAsyncData(() => loadManifest(shipment), [shipment])
    const title = `${text.paper.manifest} ${shipment}`
    const back = { href: '/shipments', label: text.nav.shipments }

    if (!sales || sales.length === 0) {
        return (
            <Page title={title} back={back}>
                {sales ? (
                    <Panel flush>
                        <Empty>{text.paper.noCars}</Empty>
                    </Panel>
                ) : (
                    <LoadState loading={loading} error={error} onRetry={reload} />
                )}
            </Page>
        )
    }
    return (
        <PaperPage title={title} back={back}>
            <ManifestTemplate shipment={shipment} sales={sales} />
        </PaperPage>
    )
})
