'use client'

import { useSearchParams } from 'next/navigation'
import { ComponentType, Suspense } from 'react'

function QueryReader({ Content }: { Content: ComponentType<{ query: URLSearchParams }> }) {
    const query = new URLSearchParams(useSearchParams().toString())
    return <Content key={query.toString()} query={query} />
}

/** The app is exported as static files, so record pages read their id from ?id= in the browser. */
export const withQuery = (Content: ComponentType<{ query: URLSearchParams }>) =>
    function QueryPage() {
        return (
            <Suspense>
                <QueryReader Content={Content} />
            </Suspense>
        )
    }
