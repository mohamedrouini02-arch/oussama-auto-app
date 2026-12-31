'use client'

import LeadForm from '@/components/leads/LeadForm'
import { Page } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { createLead } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

export default function NewLeadPage() {
    const { text } = useText()
    const router = useRouter()

    return (
        <Page title={text.leads.new} back="/orders" narrow>
            <LeadForm
                cancelHref="/orders"
                onSave={async fields => {
                    const { id } = await createLead(fields)
                    router.replace(`/orders/details?id=${id}`)
                }}
            />
        </Page>
    )
}
