'use client'

import { LoadState, Page } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { withQuery } from '@/components/ui/with-query'
import ModelForm from '@/components/website/ModelForm'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useText } from '@/hooks/useText'
import { deleteModel, fetchModel, saveModel } from '@/lib/website-content'
import { useRouter } from 'next/navigation'

function EditModel({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const router = useRouter()
    const id = query.get('id')
    const { data: model, loading, error, reload } = useAsyncData(async () => (id ? fetchModel(id) : null), [id])

    return (
        <Page
            title={id ? text.website.editModel : text.website.addModel}
            back={{ href: '/website', label: text.website.title }}
            actions={
                model && (
                    <ConfirmButton
                        label={text.common.delete}
                        question={text.website.deleteModel}
                        onConfirm={async () => {
                            await deleteModel(model.id)
                            router.push('/website')
                        }}
                    />
                )
            }
        >
            {id && !model ? (
                <LoadState loading={loading} error={error} onRetry={reload} />
            ) : (
                <ModelForm
                    model={model || undefined}
                    onSave={async fields => {
                        await saveModel(fields, model?.id)
                        router.push('/website')
                    }}
                />
            )}
        </Page>
    )
}

export default withQuery(EditModel)
