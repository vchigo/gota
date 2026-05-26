import { createClient } from '@/lib/supabase/server'
import ClientesList from './ClientesList'
import { MetricCard } from '@/components/ui/MetricCard'
import type { ClienteStatusAtual } from '@/lib/types'

export const dynamic = 'force-dynamic'

const validStatus = ['vencido', 'proximo', 'em_dia', 'contatados'] as const
type StatusInicial = (typeof validStatus)[number] | 'todos'

export default async function Home({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: vendedor } = user
    ? await supabase
        .from('vendedor')
        .select('role')
        .eq('id_vendedor', user.id)
        .single()
    : { data: null }

  const isGerente = vendedor?.role === 'gerente'
  const userId = user?.id ?? null

  const statusRaw = typeof searchParams.status === 'string' ? searchParams.status : ''
  const statusInicial: StatusInicial = (validStatus as readonly string[]).includes(statusRaw)
    ? (statusRaw as StatusInicial)
    : 'todos'

  const hoje = new Date()
  const hojeISO = hoje.toISOString().split('T')[0]
  const em30Dias = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0]

  // Vendedor só vê clientes próprios ou ainda sem contato.
  const visibility = isGerente || !userId
    ? null
    : `id_vendedor.is.null,id_vendedor.eq.${userId}`

  let baseClientes = supabase.from('cliente_status_atual').select('*')
  if (visibility) baseClientes = baseClientes.or(visibility)

  let baseVencidos = supabase
    .from('cliente_status_atual')
    .select('id_cliente_equipamento', { count: 'exact', head: true })
    .lt('data_vencimento', hojeISO)
    .is('primeiro_contato', null)
  if (visibility) baseVencidos = baseVencidos.or(visibility)

  let baseProximos = supabase
    .from('cliente_status_atual')
    .select('id_cliente_equipamento', { count: 'exact', head: true })
    .gte('data_vencimento', hojeISO)
    .lte('data_vencimento', em30Dias)
    .is('primeiro_contato', null)
  if (visibility) baseProximos = baseProximos.or(visibility)

  let baseEmDia = supabase
    .from('cliente_status_atual')
    .select('id_cliente_equipamento', { count: 'exact', head: true })
    .or(`data_vencimento.gt.${em30Dias},data_vencimento.is.null`)
    .is('primeiro_contato', null)
  if (visibility) baseEmDia = baseEmDia.or(visibility)

  let baseContatados = supabase
    .from('cliente_status_atual')
    .select('id_cliente_equipamento', { count: 'exact', head: true })
    .not('primeiro_contato', 'is', null)
  if (visibility) baseContatados = baseContatados.or(visibility)

  const vendedoresPromise = isGerente
    ? supabase
        .from('vendedor')
        .select('id_vendedor, nome')
        .eq('ativo', true)
        .order('nome', { ascending: true })
    : Promise.resolve({ data: [] as { id_vendedor: string; nome: string }[] })

  const [
    { data: clientes, error },
    { count: vencidosCount },
    { count: proximosCount },
    { count: emDiaCount },
    { count: contatadosCount },
    { data: vendedoresList },
  ] = await Promise.all([
    baseClientes,
    baseVencidos,
    baseProximos,
    baseEmDia,
    baseContatados,
    vendedoresPromise,
  ])

  if (error) {
    console.error('Error fetching clientes:', error)
    return (
      <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">
        Erro ao carregar os clientes. Por favor, tente novamente mais tarde.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
          Carteira de clientes
        </h2>
        <p className="text-sm text-text-muted">
          {isGerente
            ? 'Acompanhe o ciclo de reposição de refis e priorize os próximos contatos.'
            : 'Visualizando seus clientes e clientes ainda sem vendedor responsável.'}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Vencidos"
          value={vencidosCount ?? 0}
          icon="alert-circle"
          tone="danger"
          hint="Sem contato"
          index={0}
          href={statusInicial === 'vencido' ? '/' : '/?status=vencido'}
          active={statusInicial === 'vencido'}
        />
        <MetricCard
          label="Vencendo em 30 dias"
          value={proximosCount ?? 0}
          icon="clock"
          tone="warning"
          hint="Sem contato"
          index={1}
          href={statusInicial === 'proximo' ? '/' : '/?status=proximo'}
          active={statusInicial === 'proximo'}
        />
        <MetricCard
          label="Em dia"
          value={emDiaCount ?? 0}
          icon="check-circle"
          tone="success"
          hint="Sem urgência"
          index={2}
          href={statusInicial === 'em_dia' ? '/' : '/?status=em_dia'}
          active={statusInicial === 'em_dia'}
        />
        <MetricCard
          label="Contatados"
          value={contatadosCount ?? 0}
          icon="phone"
          tone="primary"
          hint="Clientes em atendimento"
          index={3}
          href={statusInicial === 'contatados' ? '/' : '/?status=contatados'}
          active={statusInicial === 'contatados'}
        />
      </div>

      <ClientesList
        clientes={(clientes ?? []) as ClienteStatusAtual[]}
        statusInicial={statusInicial}
        vendedores={isGerente ? (vendedoresList ?? []) : []}
        isGerente={isGerente}
      />
    </div>
  )
}
