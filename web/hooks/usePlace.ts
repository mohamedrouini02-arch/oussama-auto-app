import { canGoBack, recall, remember, restoreScroll } from '@/lib/page-memory'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

/** State that is still there when the user comes back to the page. The name must differ from page to page. */
export function useKept<T>(name: string, initial: T) {
    const [value, setValue] = useState<T>(() => recall<T>(name) ?? initial)
    useEffect(() => remember(name, value), [name, value])
    return [value, setValue] as const
}

/** Scrolls a page that was returned to back to where it was left. */
export function useScrollRestore() {
    const pathname = usePathname()
    const query = useSearchParams()
    useEffect(() => restoreScroll(), [pathname, query])
}

/** Returns to the previous page of the app. A page that was opened directly goes to its parent. */
export function useBack() {
    const router = useRouter()
    return useCallback((parent: string) => (canGoBack() ? router.back() : router.replace(parent)), [router])
}
