import { useCallback, useEffect, useRef, useState } from 'react'

/** Loads data when the page opens or a dependency changes, and again on reload(). */
export function useAsyncData<T>(load: () => Promise<T>, dependencies: readonly unknown[] = []) {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const latestRequest = useRef(0)

    const reload = useCallback(async () => {
        const request = ++latestRequest.current
        try {
            const result = await load()
            if (request !== latestRequest.current) return
            setData(result)
            setError(null)
        } catch (cause) {
            if (request !== latestRequest.current) return
            setError(cause instanceof Error ? cause.message : String(cause))
        } finally {
            if (request === latestRequest.current) setLoading(false)
        }
    }, dependencies)

    useEffect(() => {
        setLoading(true)
        reload()
    }, [reload])

    return { data, error, loading, reload, setData }
}

/** Runs a save, keeping the button busy and the error message on screen. */
export function useAction() {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const run = useCallback(async (action: () => Promise<unknown>) => {
        setBusy(true)
        setError(null)
        try {
            await action()
            return true
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
            return false
        } finally {
            setBusy(false)
        }
    }, [])

    return { busy, error, run, setError }
}
