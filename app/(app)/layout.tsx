import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Upload, LayoutDashboard, Home } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import LogoutButton from '@/components/LogoutButton'
import SettingsMenu from '@/components/SettingsMenu'
import HeaderProfile from '@/components/HeaderProfile'
import { GotaLogo } from '@/components/ui/GotaLogo'
import { getPublicConfig } from '@/lib/config'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const appConfig = getPublicConfig()
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: vendedor } = await supabase
    .from('vendedor')
    .select('nome, role, ativo')
    .eq('id_vendedor', user.id)
    .single()

  if (vendedor && vendedor.ativo === false) {
    await supabase.auth.signOut()
    redirect('/login')
  }

  const isGerente = vendedor?.role === 'gerente'
  const nomeAtual = vendedor?.nome ?? user.email ?? 'Usuário'
  const isDefaultBrand = appConfig.appName === 'gota'

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            {appConfig.logos.horizontalUrl ? (
              <Image
                src={appConfig.logos.horizontalUrl}
                alt={appConfig.appName}
                width={180}
                height={40}
                priority
                unoptimized
                className="h-9 w-auto"
              />
            ) : isDefaultBrand ? (
              <GotaLogo
                animated={false}
                className="font-display text-2xl font-bold tracking-tight text-text"
              />
            ) : (
              <>
                <Image
                  src={appConfig.logos.iconUrl}
                  alt=""
                  width={28}
                  height={28}
                  priority
                  unoptimized
                  className="h-7 w-7"
                />
                <span className="font-display text-xl font-bold tracking-tight text-text">
                  {appConfig.appName}
                </span>
              </>
            )}
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            {isGerente && (
              <>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
                >
                  <Home className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Clientes</span>
                </Link>
                <Link
                  href="/importar"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
                >
                  <Upload className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Importar</span>
                </Link>
                <Link
                  href="/painel"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Painel</span>
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <HeaderProfile nomeAtual={nomeAtual} />
            <SettingsMenu isGerente={isGerente} />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>

      <footer className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-t border-border py-4 text-center text-xs text-text-muted">
          &copy; {new Date().getFullYear()} {appConfig.appName} · {appConfig.companyName}
          {appConfig.author && (
            <>
              {' '}
              ·{' '}
              <a
                href={appConfig.author.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary transition-colors hover:text-primary-dark hover:underline"
              >
                {appConfig.author.name}
              </a>
            </>
          )}
        </div>
      </footer>
    </div>
  )
}
