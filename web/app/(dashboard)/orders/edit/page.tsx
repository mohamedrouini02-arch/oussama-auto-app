'use client'

import LeadForm from '@/components/leads/LeadForm'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { fetchLead, updateLead } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

function EditLead({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const id = Number(query.get('id'))
    const { data: lead, loading, error, reload } = useAsyncData(() => fetchLead(id), [id])
    const detailsHref = `/orders/details?id=${id}`

    return (
        <Page title={lead?.customer_name || text.common.edit} back={{ href: detailsHref, label: text.common.back }} narrow>
            {lead ? (
                <LeadForm
                    lead={lead}
                    cancelHref={detailsHref}
                    onSave={async fields => {
                        await updateLead(id, fields)
                        router.push(detailsHref)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(EditLead)
