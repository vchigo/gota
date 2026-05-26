import { notFound } from 'next/navigation'
import { Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import CicloProgressBar from '@/components/CicloProgressBar'
import ContatoTimeline, { type TimelineItem } from '@/components/ContatoTimeline'
import RegistrarContatoBotao from './RegistrarContatoBotao'
import VoltarBotao from './VoltarBotao'
import type { ClienteStatusAtual, ContatoStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

type ContatoComVendedor = {
  id_contato: string
  data_contato: string
  status: ContatoStatus
  observacao: string | null
  valor_fechado: number | null
  proximo_retorno: string | null
  id_vendedor: string
  vendedor: { nome: string } | null
}

function formatDate(value: string | null) {
  if (!value) return '-'
  const d = new Date(value)
  return new Date(d.getTime() + d.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR')
}

export default async function ClienteDetalhePage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: vendedor } = await supabase
    .from('vendedor')
    .select('role')
    .eq('id_vendedor', user.id)
    .single()
  const isGerente = vendedor?.role === 'gerente'

  const { data: cliente, error: clienteError } = await supabase
    .from('cliente_status_atual')
    .select('*')
    .eq('id_cliente_equipamento', params.id)
    .single<ClienteStatusAtual>()

  if (clienteError || !cliente) {
    notFound()
  }

  const { data: contatos, error: contatosError } = await supabase
    .from('contato')
    .select(
      `
      id_contato,
      data_contato,
      status,
      observacao,
      valor_fechado,
      proximo_retorno,
      id_vendedor,
      vendedor:vendedor ( nome )
    `
    )
    .eq('id_cliente_equipamento', params.id)
    .order('data_contato', { ascending: false })
    .order('created_at', { ascending: false })
    .returns<ContatoComVendedor[]>()

  if (contatosError) {
    console.error('Error fetching contatos:', contatosError)
  }

  const timeline: TimelineItem[] = (contatos ?? []).map(c => ({
    id: c.id_contato,
    data_contato: c.data_contato,
    status: c.status,
    observacao: c.observacao,
    valor_fechado: c.valor_fechado,
    proximo_retorno: c.proximo_retorno,
    vendedor_nome: c.vendedor?.nome ?? null,
  }))

  const firstContato =
    contatos && contatos.length > 0 ? contatos[contatos.length - 1] : null
  const isProtectedByOther =
    cliente.protecao_ativa &&
    firstContato &&
    firstContato.id_vendedor !== user.id &&
    !isGerente

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm">
        <VoltarBotao />
      </div>

      <header className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-text sm:text-2xl">
              {cliente.cliente_nome}
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {cliente.equipamento} · periodicidade {cliente.periodicidade}
            </p>
            {cliente.celular && (
              <p className="mt-0.5 text-sm text-text-muted">{cliente.celular}</p>
            )}
          </div>

          <div className="flex flex-col items-stretch gap-2 sm:items-end">
            {isProtectedByOther ? (
              <div className="inline-flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                <Lock className="h-4 w-4" />
                Restrito a{' '}
                <strong className="font-semibold">{cliente.vendedor_nome}</strong>{' '}
                até {formatDate(cliente.protecao_ate)}
              </div>
            ) : (
              <RegistrarContatoBotao
                clienteId={cliente.id_cliente_equipamento}
                clienteNome={cliente.cliente_nome}
              />
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Última troca
            </dt>
            <dd className="mt-0.5 text-text">{formatDate(cliente.ultima_troca_refil)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Próximo vencimento
            </dt>
            <dd className="mt-0.5 text-text">{formatDate(cliente.data_vencimento)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Data de compra
            </dt>
            <dd className="mt-0.5 text-text">{formatDate(cliente.data_compra)}</dd>
          </div>
        </div>
      </header>

      <CicloProgressBar
        ultimaTroca={cliente.ultima_troca_refil}
        vencimento={cliente.data_vencimento}
      />

      <section>
        <h3 className="mb-3 text-lg font-semibold text-text">Histórico de contatos</h3>
        <ContatoTimeline items={timeline} />
      </section>
    </div>
  )
}
