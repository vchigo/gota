import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { MetricCard } from '@/components/ui/MetricCard'
import RemoverProtecaoBotao from './RemoverProtecaoBotao'

export const dynamic = 'force-dynamic'

type VendedorStats = {
  id: string
  nome: string
  emContato: number
  trocado: number
  semInteresse: number
  invalido: number
  agendado: number
  total: number
  taxaAgendados: number
  taxaConversao: number
}

const months = [
  { value: 1, label: 'Janeiro' },
  { value: 2, label: 'Fevereiro' },
  { value: 3, label: 'Março' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Maio' },
  { value: 6, label: 'Junho' },
  { value: 7, label: 'Julho' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setembro' },
  { value: 10, label: 'Outubro' },
  { value: 11, label: 'Novembro' },
  { value: 12, label: 'Dezembro' },
]

function formatDate(value: string | null) {
  if (!value) return '-'
  const d = new Date(value)
  return new Date(d.getTime() + d.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR')
}

export default async function PainelPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userVendedor } = await supabase
    .from('vendedor')
    .select('role')
    .eq('id_vendedor', user.id)
    .single()

  if (userVendedor?.role !== 'gerente') {
    redirect('/')
  }

  const hoje = new Date()
  const mes = searchParams.mes ? parseInt(String(searchParams.mes), 10) : hoje.getMonth() + 1
  const ano = searchParams.ano ? parseInt(String(searchParams.ano), 10) : hoje.getFullYear()
  const diasSemContato = searchParams.diasSemContato
    ? parseInt(String(searchParams.diasSemContato), 10)
    : 30

  const startDate = new Date(ano, mes - 1, 1).toISOString().split('T')[0]
  const endDate = new Date(ano, mes, 0).toISOString().split('T')[0]
  const hojeISO = hoje.toISOString().split('T')[0]
  const cutoffSemContato = new Date(hoje.getTime() - diasSemContato * 86400000)
    .toISOString()
    .split('T')[0]

  const [
    { data: vendedores },
    { data: contatos },
    { count: totalClientes },
    { data: protegidos },
    { data: listaAtencao },
    { data: ultimaImportacao },
  ] = await Promise.all([
    supabase
      .from('vendedor')
      .select('id_vendedor, nome')
      .eq('role', 'vendedor')
      .eq('ativo', true),
    supabase
      .from('contato')
      .select('id_vendedor, status, data_contato')
      .gte('data_contato', startDate)
      .lte('data_contato', endDate),
    supabase
      .from('cliente_equipamento')
      .select('id_cliente_equipamento', { count: 'exact', head: true }),
    supabase
      .from('cliente_status_atual')
      .select(
        'id_cliente_equipamento, cliente_nome, equipamento, vendedor_nome, protecao_ate, primeiro_contato'
      )
      .eq('protecao_ativa', true)
      .order('protecao_ate', { ascending: true }),
    supabase
      .from('cliente_status_atual')
      .select(
        'id_cliente_equipamento, cliente_nome, equipamento, data_vencimento, primeiro_contato'
      )
      .lt('data_vencimento', hojeISO)
      .or(`primeiro_contato.is.null,primeiro_contato.lte.${cutoffSemContato}`)
      .order('data_vencimento', { ascending: true })
      .limit(50),
    supabase
      .from('historico_importacao')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const ultimaImportacaoTxt = ultimaImportacao?.created_at
    ? `Última importação: ${new Date(ultimaImportacao.created_at).toLocaleDateString('pt-BR')}`
    : 'Sem importações ainda'

  const statsByVendedor: Record<string, VendedorStats> = {}

  if (vendedores) {
    for (const v of vendedores) {
      statsByVendedor[v.id_vendedor] = {
        id: v.id_vendedor,
        nome: v.nome,
        emContato: 0,
        trocado: 0,
        semInteresse: 0,
        invalido: 0,
        agendado: 0,
        total: 0,
        taxaAgendados: 0,
        taxaConversao: 0,
      }
    }
  }

  if (contatos) {
    for (const c of contatos) {
      const vId = c.id_vendedor as string
      if (statsByVendedor[vId]) {
        statsByVendedor[vId].total += 1
        if (c.status === 'Em Contato') statsByVendedor[vId].emContato += 1
        if (c.status === 'Trocado') statsByVendedor[vId].trocado += 1
        if (c.status === 'Sem Interesse') statsByVendedor[vId].semInteresse += 1
        if (c.status === 'Inválido') statsByVendedor[vId].invalido += 1
        if (c.status === 'Agendado') statsByVendedor[vId].agendado += 1
      }
    }
  }

  const statsList = Object.values(statsByVendedor)
    .map(s => ({
      ...s,
      taxaAgendados: s.total > 0 ? (s.agendado / s.total) * 100 : 0,
      taxaConversao: s.total > 0 ? (s.trocado / s.total) * 100 : 0,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome))

  const totalContatosMes = statsList.reduce((acc, s) => acc + s.total, 0)
  const totalTrocadosMes = statsList.reduce((acc, s) => acc + s.trocado, 0)
  const taxaGeral =
    totalContatosMes > 0 ? (totalTrocadosMes / totalContatosMes) * 100 : 0

  const years = Array.from({ length: 5 }, (_, i) => hoje.getFullYear() - i)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            Painel gerencial
          </h2>
          <p className="text-sm text-text-muted">
            Acompanhamento da equipe comercial e atenção aos clientes esquecidos.
          </p>
        </div>
        <form className="flex flex-wrap items-end gap-2 text-sm">
          <div>
            <label htmlFor="mes" className="mb-1 block text-xs font-medium text-text-muted">
              Mês
            </label>
            <select
              id="mes"
              name="mes"
              defaultValue={mes}
              className="rounded-md border border-border bg-white px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {months.map(m => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ano" className="mb-1 block text-xs font-medium text-text-muted">
              Ano
            </label>
            <select
              id="ano"
              name="ano"
              defaultValue={ano}
              className="rounded-md border border-border bg-white px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {years.map(y => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="diasSemContato"
              className="mb-1 block text-xs font-medium text-text-muted"
            >
              Sem contato há (dias)
            </label>
            <input
              id="diasSemContato"
              name="diasSemContato"
              type="number"
              min={1}
              defaultValue={diasSemContato}
              className="w-24 rounded-md border border-border bg-white px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-dark"
          >
            Aplicar
          </button>
        </form>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total de clientes"
          value={totalClientes ?? 0}
          icon="users"
          tone="primary"
          hint={ultimaImportacaoTxt}
          index={0}
        />
        <MetricCard
          label="Contatos no período"
          value={totalContatosMes}
          icon="phone"
          tone="primary"
          hint={`${months[mes - 1]?.label} ${ano}`}
          index={1}
        />
        <MetricCard
          label="Vendas fechadas"
          value={totalTrocadosMes}
          icon="trending-up"
          tone="success"
          hint="Status Trocado"
          index={2}
        />
        <MetricCard
          label="Taxa de conversão"
          value={`${taxaGeral.toFixed(1)}%`}
          icon="trending-up"
          tone={taxaGeral >= 30 ? 'success' : taxaGeral >= 15 ? 'warning' : 'danger'}
          hint="Trocado / total"
          index={3}
        />
      </div>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-text">Métricas por vendedor</h3>
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">Vendedor</th>
                <th className="px-4 py-3 text-right">Em contato</th>
                <th className="px-4 py-3 text-right">Agendado</th>
                <th className="px-4 py-3 text-right">Trocado</th>
                <th className="px-4 py-3 text-right">Sem interesse</th>
                <th className="px-4 py-3 text-right">Inválido</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">% Agendados</th>
                <th className="px-4 py-3 text-right">% Conversão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {statsList.map(stat => (
                <tr key={stat.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 font-medium text-text">{stat.nome}</td>
                  <td className="px-4 py-3 text-right text-text-muted">
                    {stat.emContato}
                  </td>
                  <td className="px-4 py-3 text-right text-text-muted">{stat.agendado}</td>
                  <td className="px-4 py-3 text-right text-text-muted">{stat.trocado}</td>
                  <td className="px-4 py-3 text-right text-text-muted">
                    {stat.semInteresse}
                  </td>
                  <td className="px-4 py-3 text-right text-text-muted">{stat.invalido}</td>
                  <td className="px-4 py-3 text-right font-semibold text-text">
                    {stat.total}
                  </td>
                  <td className="px-4 py-3 text-right text-text-muted">
                    {stat.taxaAgendados.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right text-text-muted">
                    {stat.taxaConversao.toFixed(1)}%
                  </td>
                </tr>
              ))}
              {statsList.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-text-muted">
                    Nenhum vendedor ativo no período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-text">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Clientes em atenção
          <span className="text-sm font-normal text-text-muted">
            (vencidos sem contato há mais de {diasSemContato} dias)
          </span>
        </h3>
        {(!listaAtencao || listaAtencao.length === 0) ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-text-muted">
            Tudo certo. Nenhum cliente em atenção.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-card">
            {listaAtencao.map(c => (
              <li key={c.id_cliente_equipamento}>
                <Link
                  href={`/clientes/${c.id_cliente_equipamento}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-text">{c.cliente_nome}</p>
                    <p className="truncate text-xs text-text-muted">
                      {c.equipamento} · venc. {formatDate(c.data_vencimento as string | null)}
                      {c.primeiro_contato &&
                        ` · último contato em ${formatDate(c.primeiro_contato as string | null)}`}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-text">Clientes restringidos</h3>
        {(!protegidos || protegidos.length === 0) ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-text-muted">
            Nenhum cliente restringido no momento.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-card">
            {protegidos.map(c => (
              <li
                key={c.id_cliente_equipamento}
                className="relative transition-colors hover:bg-slate-50"
              >
                <Link
                  href={`/clientes/${c.id_cliente_equipamento}`}
                  className="absolute inset-0"
                  aria-label={`Abrir ${c.cliente_nome}`}
                />
                <div className="relative flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 pointer-events-none">
                    <p className="truncate font-medium text-text">{c.cliente_nome}</p>
                    <p className="truncate text-xs text-text-muted">
                      {c.equipamento} · com{' '}
                      <strong className="font-medium text-text">{c.vendedor_nome}</strong>{' '}
                      até {formatDate(c.protecao_ate as string | null)}
                    </p>
                  </div>
                  <div className="relative z-10">
                    <RemoverProtecaoBotao
                      clienteId={c.id_cliente_equipamento as string}
                      clienteNome={c.cliente_nome as string}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
