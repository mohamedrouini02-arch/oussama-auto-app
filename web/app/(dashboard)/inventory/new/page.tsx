'use client'

import CarForm from '@/components/stock/CarForm'
import { Page } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { createCar } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

export default function NewCarPage() {
    const { text } = useText()
    const router = useRouter()

    return (
        <Page title={text.stock.new} back="/inventory">
            <CarForm
                cancelHref="/inventory"
                onSave={async car => {
                    const { id } = await createCar(car)
                    router.replace(`/inventory/details?id=${id}`)
                }}
            />
        </Page>
    )
}
