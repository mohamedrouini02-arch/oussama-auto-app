'use client'

import SaleRow from '@/components/sales/SaleRow'
import { ButtonLink, Empty, FilterSelect, LoadState, Money, Page, Panel, SearchBox, Tabs } from '@/components/ui'
import { withQuery } from '@/components/ui/with-query'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { isOpenSale, missingItems, remaining, Sale, saleCar, saleStage } from '@/lib/sales'
import { fetchSales, fetchShipments } from '@/lib/workflow-api'
import { Plus } from 'lucide-react'

const FILTERS = {
    open: isOpenSale,
    unpaid: (sale: Sale) => remaining(sale) > 0,
    incomplete: (sale: Sale) => missingItems(sale).length > 0,
    delivered: (sale: Sale) => saleStage(sale) === 'delivered',
    all: () => true,
}
type Filter = keyof typeof FILTERS
const NO_SHIPMENT = '-'

const matchesSearch = (sale: Sale, search: string) =>
    [sale.customer_name, sale.customer_phone, sale.customer_address, sale.customer_id_card, saleCar(sale), sale.car_vin, sale.order_number, sale.batch_name]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim())

function SalesPage({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    // The Today page links straight to one of the tabs.
    const requested = query.get('show')
    const firstFilter = requested && requested in FILTERS ? (requested as Filter) : 'open'
    const { data, loading, error, reload } = useAsyncData(async () => {
        const [sales, shipments] = await Promise.all([fetchSales(), fetchShipments()])
        return { sales, shipments }
    })
    const [filter, setFilter] = useKept<Filter>('sales.filter', firstFilter)
    const [search, setSearch] = useKept('sales.search', '')
    const [shipment, setShipment] = useKept('sales.shipment', '')

    // Incomplete files are listed on the Today page, and only show here when opened from there.
    const tabs = (Object.keys(FILTERS) as Filter[]).filter(value => value !== 'incomplete' || filter === 'incomplete')
    const labels: Record<Filter, string> = {
        open: text.sales.open,
        unpaid: text.sales.unpaid,
        incomplete: text.sales.incomplete,
        delivered: text.stage.delivered,
        all: text.common.all,
    }
    const inShipment = (data?.sales || []).filter(
        sale => !shipment || (shipment === NO_SHIPMENT ? !sale.batch_name : sale.batch_name === shipment)
    )
    const visible = inShipment.filter(sale => (search.trim() ? matchesSearch(sale, search) : FILTERS[filter](sale)))
    const totalLeft = visible.reduce((sum, sale) => sum + remaining(sale), 0)

    return (
        <Page
            title={text.sales.title}
            actions={
                <ButtonLink href="/sales/new" look="primary">
                    <Plus className="h-4 w-4" aria-hidden />
                    {text.sales.new}
                </ButtonLink>
            }
        >
            {!data ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <div className="space-y-3">
                    <Tabs
                        label={text.sales.title}
                        value={filter}
                        onChange={setFilter}
                        options={tabs.map(value => ({
                            value,
                            label: labels[value],
                            count: inShipment.filter(FILTERS[value]).length,
                        }))}
                    />
                    <div className="flex flex-wrap gap-2">
                        <SearchBox value={search} onChange={setSearch} />
                        <FilterSelect label={text.sales.allShipments} value={shipment} onChange={event => setShipment(event.target.value)}>
                            <option value="">{text.sales.allShipments}</option>
                            {data.shipments.map(row => (
                                <option key={row.id} value={row.name}>
                                    {row.name}
                                </option>
                            ))}
                            <option value={NO_SHIPMENT}>{text.sales.noShipment}</option>
                        </FilterSelect>
                    </div>
                    <Panel
                        flush
                        title={text.common.cars(visible.length)}
                        aside={
                            totalLeft > 0 && (
                                <span className="text-sm">
                                    {text.sales.left}: <Money amount={totalLeft} className="font-semibold" />
                                </span>
                            )
                        }
                    >
                        {visible.length === 0 ? (
                            <Empty>{text.sales.empty}</Empty>
                        ) : (
                            <ul className="divide-y divide-line">
                                {visible.map(sale => (
                                    <SaleRow key={sale.id} sale={sale} />
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>
            )}
        </Page>
    )
}

export default withQuery(SalesPage)
