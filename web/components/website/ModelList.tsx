'use client'

import { Badge, Button, ButtonLink, Empty, ErrorNote, FilterSelect, LoadState, Money, Panel, SearchBox } from '@/components/ui'
import { useAction, useAsyncData } from '@/hooks/useAsyncData'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { fetchModels, ORIGINS, saveModel, websiteImageUrl, WebsiteModel } from '@/lib/website-content'

export default function ModelList() {
    const { text, language } = useText()
    const { busy, error: saveError, run } = useAction()
    const { data: models, loading, error, reload } = useAsyncData(fetchModels)
    const [search, setSearch] = useKept('website.search', '')
    const [origin, setOrigin] = useKept('website.origin', '')

    if (!models) return <LoadState loading={loading} error={error} onRetry={reload} />

    const wanted = search.trim().toLowerCase()
    const visible = models.filter(
        car =>
            (!origin || car.origin === origin) &&
            `${car.brand} ${car.model} ${car.brand_ar} ${car.model_ar}`.toLowerCase().includes(wanted)
    )

    const change = (car: WebsiteModel, fields: Partial<WebsiteModel>) =>
        run(async () => {
            await saveModel(fields, car.id)
            await reload()
        })

    return (
        <>
            <div className="flex flex-col gap-2 sm:flex-row">
                <SearchBox value={search} onChange={setSearch} />
                <FilterSelect label={text.website.origin} value={origin} onChange={event => setOrigin(event.target.value)}>
                    <option value="">
                        {text.website.origin}: {text.common.all}
                    </option>
                    {ORIGINS.map(value => (
                        <option key={value} value={value}>
                            {text.website.origins[value]}
                        </option>
                    ))}
                </FilterSelect>
            </div>
            <ErrorNote>{saveError}</ErrorNote>
            <Panel flush>
                {visible.length === 0 && <Empty>{text.website.noModels}</Empty>}
                <ul className="divide-y divide-line">
                    {visible.map(car => (
                        <li key={car.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 sm:px-6">
                            <img
                                src={websiteImageUrl(car.image)}
                                alt=""
                                loading="lazy"
                                className="h-16 w-24 shrink-0 rounded-sm bg-raised object-cover"
                            />
                            <div className="min-w-0 flex-1">
                                <p className="font-medium">
                                    {language === 'ar' ? `${car.brand_ar} ${car.model_ar}` : `${car.brand} ${car.model}`}{' '}
                                    <bdi className="font-normal text-muted">
                                        {car.year}
                                        {car.end_year && `-${car.end_year}`}
                                    </bdi>
                                </p>
                                <p className="mt-0.5 text-sm">
                                    <Money amount={car.price_min} millions />
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    <Badge tone={car.is_active ? 'ok' : 'neutral'}>{car.is_active ? text.website.visible : text.website.hidden}</Badge>
                                    {car.is_popular && <Badge tone="brand">{text.website.popular}</Badge>}
                                    <Badge>{text.website.origins[car.origin]}</Badge>
                                </div>
                            </div>
                            <div className="flex w-full flex-wrap gap-2 md:w-auto">
                                <Button small look="quiet" disabled={busy} onClick={() => change(car, { is_popular: !car.is_popular })}>
                                    {car.is_popular ? text.website.unmarkPopular : text.website.markPopular}
                                </Button>
                                <Button small disabled={busy} onClick={() => change(car, { is_active: !car.is_active })}>
                                    {car.is_active ? text.website.hide : text.website.show}
                                </Button>
                                <ButtonLink small href={`/website/cars/edit?id=${car.id}`}>
                                    {text.common.edit}
                                </ButtonLink>
                            </div>
                        </li>
                    ))}
                </ul>
            </Panel>
        </>
    )
}
