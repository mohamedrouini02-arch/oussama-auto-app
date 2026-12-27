'use client'

import PaperPage from '@/components/paper/PaperPage'
import { LoadState, Page } from '@/components/ui'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { Lead, StockCar } from '@/lib/leads'
import { fetchCar, fetchLead, fetchSale } from '@/lib/workflow-api'
import { ReactNode } from 'react'
import { PaperData, paperBlanks, paperData } from '@/lib/paper'

interface SalePaperProps {
    saleId: string
    kind: 'order' | 'contract'
    children: (data: PaperData) => ReactNode
}

async function loadPaper(saleId: string) {
    const sale = await fetchSale(saleId)
    if (!sale) return null
    const [lead, car]: [Lead | null, StockCar | null] = await Promise.all([
        sale.related_order_id ? fetchLead(Number(sale.related_order_id)) : null,
        sale.related_car_id ? fetchCar(sale.related_car_id) : null,
    ])
    return paperData(sale, lead, car)
}

/** Loads a sale and shows its order form or contract, saying which details will print empty. */
export default function SalePaper({ saleId, kind, children }: SalePaperProps) {
    const { text } = useText()
    const { data, loading, error, reload } = useAsyncData(() => loadPaper(saleId), [saleId])
    const file = { href: `/sales/details?id=${saleId}`, label: text.nav.sales }

    if (!data) {
        return (
            <Page title={text.paper[kind]} back={file}>
                <LoadState loading={loading} error={error} onRetry={reload} />
            </Page>
        )
    }

    const other = kind === 'order' ? { href: `/finance/contract?id=${saleId}`, label: text.paper.contract } : { href: `/finance/invoice?id=${saleId}`, label: text.paper.order }
    return (
        <PaperPage
            title={text.paper[kind]}
            back={file}
            links={[other]}
            blanks={{ labels: paperBlanks(data, kind).map(name => text.paper.fields[name]), href: `/sales/edit?id=${saleId}` }}
        >
            {children(data)}
        </PaperPage>
    )
}
