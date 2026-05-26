'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { Lock, Mail, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { GotaLogo } from '@/components/ui/GotaLogo'
import { getPublicConfig } from '@/lib/config'

export default function LoginPage() {
  const appConfig = getPublicConfig()
  const isDefaultBrand = appConfig.appName === 'gota'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError(signInError.message)
      setLoading(false)
      return
    }

    router.push('/')
    router.refresh()
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-slate-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          {isDefaultBrand ? (
            <GotaLogo
              className="font-display text-5xl font-bold tracking-tight text-text"
              fallDistance={260}
            />
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Image
                src={appConfig.logos.iconUrl}
                alt=""
                width={56}
                height={56}
                priority
                unoptimized
              />
              <h1 className="font-display text-3xl font-bold tracking-tight text-text">
                {appConfig.appName}
              </h1>
            </div>
          )}
        </div>

        <form
          onSubmit={handleLogin}
          className="relative z-10 space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card"
        >
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium text-text"
            >
              E-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="voce@empresa.com"
                className="block w-full rounded-md border border-border bg-white py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-text"
            >
              Senha
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="block w-full rounded-md border border-border bg-white py-2 pl-9 pr-10 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-slate-100 hover:text-text focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 p-2.5 text-sm text-red-700 ring-1 ring-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="w-full" loading={loading} size="lg">
            Entrar
          </Button>
        </form>
      </motion.div>

      <footer className="absolute bottom-4 left-0 right-0 px-4 text-center text-[11px] text-slate-400/80">
        &copy; {new Date().getFullYear()} {appConfig.appName} · {appConfig.companyName}
        {appConfig.author && (
          <>
            {' '}
            ·{' '}
            <a
              href={appConfig.author.url}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-slate-500 hover:underline"
            >
              {appConfig.author.name}
            </a>
          </>
        )}
      </footer>
    </div>
  )
}
