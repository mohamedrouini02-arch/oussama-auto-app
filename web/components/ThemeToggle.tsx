'use client'

import { Tabs } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'

const noSubscription = () => () => {}

export function ThemeToggle() {
    const { text } = useText()
    const { theme, setTheme } = useTheme()
    // The saved theme is only known in the browser, not in the exported page.
    const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false)

    return (
        <Tabs
            label={text.settings.theme}
            value={inBrowser && theme === 'dark' ? 'dark' : 'light'}
            onChange={setTheme}
            options={[
                { value: 'light', label: text.settings.light },
                { value: 'dark', label: text.settings.dark },
            ]}
        />
    )
}
