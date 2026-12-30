'use client'

import SaleForm from '@/components/sales/SaleForm'
import { LoadState, Page } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { Sale } from '@/lib/sales'
import { ensureShippingForm } from '@/lib/shipping-forms'
import { carBuyer, stockStatus } from '@/lib/stock'
import { createSale, fetchLead, fetchNextOrderNumber, fetchShipments, fetchStock } from '@/lib/workflow-api'
import { useRouter } from 'next/navigation'

function NewSale({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const orderId = Number(query.get('order_id')) || null
    const carId = query.get('car_id')

    const { data, loading, error, reload } = useAsyncData(async () => {
        const [lead, stock, shipments, orderNumber] = await Promise.all([
            orderId ? fetchLead(orderId) : null,
            carId ? fetchStock() : [],
            fetchShipments(),
            fetchNextOrderNumber(),
        ])
        const car = stock.find(row => row.id === carId)
        const buyer = car && carBuyer(car)
        const draft: Partial<Sale> = {
            order_number: orderNumber,
            customer_name: lead?.customer_name ?? buyer?.name,
            customer_phone: lead?.customer_phone ?? buyer?.phone,
            customer_email: lead?.customer_email,
            customer_address: lead?.customer_wilaya,
            car_brand: (car?.brand ?? lead?.car_brand)?.toUpperCase(),
            car_model: (car?.model ?? lead?.car_model)?.toUpperCase(),
        }
        if (car) {
            Object.assign(draft, {
                amount: car.currency === 'DZD' || !car.currency ? car.selling_price : null,
                car_trim: car.trim,
                car_year: car.year,
                car_color: car.color,
                car_milage: car.mileage,
                car_energy: car.energy,
                car_transmission: car.transmission,
                car_vin: car.vin || car.vin_number,
                vehicle_photos_urls: car.photos_urls,
            })
        }
        return {
            draft,
            shipments,
            stage: car && stockStatus(car) === 'sold' ? ('bought' as const) : ('confirmed' as const),
            links: {
                related_order_id: lead ? String(lead.id) : null,
                related_order_number: lead?.reference_number ?? null,
                related_car_id: car?.id ?? null,
                buying_currency: car?.buying_price_krw ? 'KRW' : null,
                original_buying_price: car?.buying_price_krw ?? null,
            },
        }
    }, [orderId, carId])

    return (
        <Page title={text.sales.new} back={{ href: '/sales', label: text.sales.title }}>
            {data ? (
                <SaleForm
                    sale={data.draft}
                    isNew
                    shipments={data.shipments}
                    cancelHref={orderId ? `/orders/details?id=${orderId}` : carId ? `/inventory/details?id=${carId}` : '/sales'}
                    onSave={async fields => {
                        const sale = await createSale({ ...data.links, ...fields }, data.stage)
                        // The sale is saved at this point; its shipping form can still be made from the sale file.
                        await ensureShippingForm(sale).catch(cause => console.error('Shipping form not created:', cause))
                        router.push(`/sales/details?id=${sale.id}`)
                    }}
                />
            ) : (
                <LoadState loading={loading} error={error} onRetry={reload} />
            )}
        </Page>
    )
}

export default withQuery(NewSale)
