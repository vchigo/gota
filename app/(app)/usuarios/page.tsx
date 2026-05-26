import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import UsuariosClient, { type VendedorRow } from './UsuariosClient'

export const dynamic = 'force-dynamic'

export default async function UsuariosPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: meuPerfil } = await supabase
    .from('vendedor')
    .select('role')
    .eq('id_vendedor', user.id)
    .single()

  if (meuPerfil?.role !== 'gerente') {
    redirect('/')
  }

  const { data: vendedores } = await supabase
    .from('vendedor')
    .select('id_vendedor, nome, role, ativo, created_at')
    .order('ativo', { ascending: false })
    .order('nome', { ascending: true })

  const lista = (vendedores ?? []) as VendedorRow[]

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
          Controle de usuários
        </h2>
        <p className="text-sm text-text-muted">
          Crie, edite e desative vendedores e gerentes do sistema.
        </p>
      </header>

      <UsuariosClient vendedores={lista} meuId={user.id} />
    </div>
  )
}
