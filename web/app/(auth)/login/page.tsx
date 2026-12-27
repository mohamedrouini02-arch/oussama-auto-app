'use client'

import LanguageToggle from '@/components/LanguageToggle'
import { Button, ErrorNote, Input } from '@/components/ui'
import { useText } from '@/hooks/useText'
import { supabase } from '@/lib/supabase'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'

export default function LoginPage() {
    const router = useRouter()
    const { text } = useText()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const signIn = async (event: FormEvent) => {
        event.preventDefault()
        setLoading(true)
        setError('')
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        setLoading(false)
        if (signInError) {
            setError(signInError.code === 'invalid_credentials' ? text.login.wrong : signInError.message)
            return
        }
        router.push('/')
    }

    return (
        <div className="grid min-h-dvh bg-surface lg:grid-cols-[1.2fr_1fr]">
            <div className="flex items-center justify-center bg-asphalt px-6 py-10">
                <Image src="/logo-wide.png" alt="Oussama Auto" width={600} height={200} className="w-full max-w-md" unoptimized priority />
            </div>
            <div className="flex items-start justify-center px-5 py-10 lg:items-center">
                <form onSubmit={signIn} className="w-full max-w-sm space-y-5">
                    <h1 className="text-2xl font-semibold">{text.login.title}</h1>
                    <ErrorNote>{error}</ErrorNote>
                    <Input
                        label={text.login.email}
                        type="email"
                        autoComplete="username"
                        dir="ltr"
                        value={email}
                        onChange={event => setEmail(event.target.value)}
                        required
                    />
                    <Input
                        label={text.login.password}
                        type="password"
                        autoComplete="current-password"
                        dir="ltr"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        required
                    />
                    <Button type="submit" look="primary" className="w-full" disabled={loading}>
                        {loading ? text.login.wait : text.login.submit}
                    </Button>
                    <LanguageToggle />
                </form>
            </div>
        </div>
    )
}
