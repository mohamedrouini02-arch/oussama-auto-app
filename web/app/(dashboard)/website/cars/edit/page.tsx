'use client'

import { LoadState, Page } from '@/components/ui'
import ConfirmButton from '@/components/ui/ConfirmButton'
import { withQuery } from '@/components/ui/with-query'
import ModelForm from '@/components/website/ModelForm'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useBack } from '@/hooks/usePlace'
import { useText } from '@/hooks/useText'
import { deleteModel, fetchModel, saveModel } from '@/lib/website-content'

function EditModel({ query }: { query: URLSearchParams }) {
    const { text } = useText()
    const goBack = useBack()
    const id = query.get('id')
    const { data: model, loading, error, reload } = useAsyncData(async () => (id ? fetchModel(id) : null), [id])

    return (
        <Page
            title={id ? text.website.editModel : text.website.addModel}
            back="/website"
            actions={
                model && (
                    <ConfirmButton
                        label={text.common.delete}
                        question={text.website.deleteModel}
                        onConfirm={async () => {
                            await deleteModel(model.id)
                            goBack('/website')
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
                        goBack('/website')
                    }}
                />
            )}
        </Page>
    )
}

export default withQuery(EditModel)
