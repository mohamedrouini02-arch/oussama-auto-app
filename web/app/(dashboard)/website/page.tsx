'use client'

import { buttonClass, ButtonLink, Page, Tabs } from '@/components/ui'
import ModelList from '@/components/website/ModelList'
import TextsEditor from '@/components/website/TextsEditor'
import { useKept } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { WEBSITE_URL } from '@/lib/website'
import { Plus } from 'lucide-react'

export default function WebsitePage() {
    const { text } = useText()
    const [view, setView] = useKept<'models' | 'texts'>('website.view', 'models')

    return (
        <Page
            title={text.website.title}
            subtitle={text.website.subtitle}
            actions={
                <>
                    <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className={buttonClass()}>
                        {text.website.open}
                    </a>
                    <ButtonLink look="primary" href="/website/cars/edit">
                        <Plus className="h-4 w-4" aria-hidden />
                        {text.website.addModel}
                    </ButtonLink>
                </>
            }
        >
            <div className="space-y-3">
                <Tabs
                    label={text.website.title}
                    value={view}
                    onChange={setView}
                    options={[
                        { value: 'models', label: text.website.models },
                        { value: 'texts', label: text.website.texts },
                    ]}
                />
                {view === 'models' ? <ModelList /> : <TextsEditor />}
            </div>
        </Page>
    )
}
