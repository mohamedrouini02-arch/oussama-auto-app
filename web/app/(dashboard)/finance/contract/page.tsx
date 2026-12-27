'use client'

import ContractTemplate from '@/components/finance/ContractTemplate'
import SalePaper from '@/components/paper/SalePaper'
import { withQuery } from '@/components/ui/with-query'

export default withQuery(({ query }) => (
    <SalePaper saleId={query.get('id') || ''} kind="contract">
        {data => <ContractTemplate data={data} />}
    </SalePaper>
))
