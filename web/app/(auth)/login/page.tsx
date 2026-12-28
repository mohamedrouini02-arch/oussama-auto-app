'use client'

import LanguageToggle from '@/components/LanguageToggle'
import { Button, ErrorNote, Input } from '@/components/ui'
import { GroundShadow } from '@/components/ui/CarCut'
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
        <div className="on-surface grid min-h-dvh bg-surface p-3 lg:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col justify-between overflow-hidden rounded-lg bg-brand text-night max-lg:pb-4">
                <span className="self-start rounded-ee-lg bg-night px-4">
                    <Image src="/logo-wide.png" alt="Oussama Auto" width={300} height={100} className="h-16 w-auto object-contain lg:h-24" unoptimized priority />
                </span>
                <div className="relative px-4 pt-4 lg:pb-16" aria-hidden>
                    <p dir="ltr" className="wide text-center text-[14.5vw] leading-[0.85] lg:text-[9vw]">
                        ARKANA
                    </p>
                    <div className="relative mx-auto -mt-[5%] w-[80%] animate-drive">
                        <GroundShadow />
                        <img src="/cars/renault-arkana.webp" alt="" className="relative w-full" />
                    </div>
                </div>
            </div>
            <div className="flex items-start justify-center px-5 py-10 lg:items-center">
                <form onSubmit={signIn} className="w-full max-w-sm space-y-5">
                    <h1 className="text-4xl font-bold">{text.login.title}</h1>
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
