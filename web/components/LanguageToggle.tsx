'use client'

import { Tabs } from '@/components/ui'
import { useLanguage } from '@/context/LanguageContext'

export default function LanguageToggle() {
    const { language, setLanguage } = useLanguage()
    return (
        <Tabs
            label="Language"
            value={language}
            onChange={setLanguage}
            options={[
                { value: 'en', label: 'English' },
                { value: 'ar', label: 'العربية' },
            ]}
        />
    )
}
