'use client'

import InvoiceTemplate from '@/components/finance/InvoiceTemplate'
import SalePaper from '@/components/paper/SalePaper'
import { withQuery } from '@/components/ui/with-query'

export default withQuery(({ query }) => (
    <SalePaper saleId={query.get('id') || ''} kind="order">
        {data => <InvoiceTemplate data={data} />}
    </SalePaper>
))
