/**
 * Every page visited in the app remembers its own place: tab, search, filters and
 * scroll position. Going back to it, with the app's Back or the phone's, finds it as
 * it was left. Opening the same page again from the menu starts fresh.
 */

interface Place {
    id: string
    /** How many pages of the app come before this one. */
    depth: number
}

const place = (): Place | undefined => window.history.state?.place
const storageKey = (name: string) => `place:${place()?.id}:${name}`

export const remember = (name: string, value: unknown) => sessionStorage.setItem(storageKey(name), JSON.stringify(value))

export function recall<T>(name: string): T | null {
    const stored = sessionStorage.getItem(storageKey(name))
    return stored === null ? null : (JSON.parse(stored) as T)
}

/** False on a page opened from a link outside the app or in a new tab. */
export const canGoBack = () => (place()?.depth ?? 0) > 0

/** Where a page that was left still has to be scrolled to. */
let scrollTarget: number | null = null

/** The content arrives after the page opens, so this keeps trying while the page grows. */
export function restoreScroll() {
    if (scrollTarget === null) return
    const observer = new ResizeObserver(() => {
        if (scrollTarget !== null) {
            window.scrollTo(0, scrollTarget)
            if (Math.abs(window.scrollY - scrollTarget) > 1) return
            scrollTarget = null
        }
        observer.disconnect()
    })
    observer.observe(document.body)
    return () => observer.disconnect()
}

function followHistory() {
    const { history } = window
    const push = history.pushState.bind(history)
    const replace = history.replaceState.bind(history)
    const newPlace = (depth: number): Place => ({ id: crypto.randomUUID(), depth })

    history.pushState = (state, unused, url) => push({ ...state, place: newPlace((place()?.depth ?? 0) + 1) }, unused, url)
    history.replaceState = (state, unused, url) => replace({ ...state, place: place() ?? newPlace(0) }, unused, url)
    history.replaceState(history.state, '')
    history.scrollRestoration = 'manual'
    scrollTarget = recall<number>('scroll')

    window.addEventListener('popstate', () => {
        scrollTarget = recall<number>('scroll') ?? 0
    })
    window.addEventListener('scroll', () => scrollTarget === null && remember('scroll', window.scrollY), { passive: true })
    // Whoever starts scrolling or tapping has taken over.
    for (const input of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        window.addEventListener(input, () => (scrollTarget = null), { passive: true })
    }
}

if (typeof window !== 'undefined') followHistory()
