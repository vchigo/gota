import { redirect } from 'next/navigation'
import { History, FileSpreadsheet } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import ImportadorPlanilha from '@/components/ImportadorPlanilha'

export const dynamic = 'force-dynamic'

type HistoricoRow = {
  id_historico_importacao: string
  arquivo_nome: string | null
  total_linhas: number
  adicionados: number
  atualizados: number
  problematicos: number
  created_at: string
  vendedor: { nome: string } | { nome: string }[] | null
}

function vendedorNome(item: HistoricoRow['vendedor']): string {
  if (!item) return '-'
  if (Array.isArray(item)) return item[0]?.nome ?? '-'
  return item.nome ?? '-'
}

function formatDateTime(value: string) {
  const d = new Date(value)
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default async function ImportarPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: vendedor } = await supabase
    .from('vendedor')
    .select('role')
    .eq('id_vendedor', user.id)
    .single()

  if (vendedor?.role !== 'gerente') {
    redirect('/')
  }

  const { data: historicoData } = await supabase
    .from('historico_importacao')
    .select(
      'id_historico_importacao, arquivo_nome, total_linhas, adicionados, atualizados, problematicos, created_at, vendedor:id_vendedor(nome)'
    )
    .order('created_at', { ascending: false })
    .limit(20)

  const historico = (historicoData ?? []) as HistoricoRow[]

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
          Importar planilha
        </h2>
        <p className="text-sm text-text-muted">
          Faça o upload da planilha Excel para atualizar dados de equipamentos dos clientes.
        </p>
      </header>

      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <ImportadorPlanilha />
      </div>

      <section className="space-y-3">
        <header className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" aria-hidden />
          <h3 className="text-lg font-semibold text-text">Histórico de importações</h3>
          <span className="text-xs text-text-muted">(últimos 20 envios)</span>
        </header>

        {historico.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-text-muted">
            Nenhuma importação registrada ainda.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Arquivo</th>
                  <th className="px-4 py-3">Gerente</th>
                  <th className="px-4 py-3 text-right">Linhas</th>
                  <th className="px-4 py-3 text-right">Novos</th>
                  <th className="px-4 py-3 text-right">Atualizados</th>
                  <th className="px-4 py-3 text-right">Problemas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {historico.map(h => (
                  <tr key={h.id_historico_importacao} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-4 py-2.5 text-text">
                      {formatDateTime(h.created_at)}
                    </td>
                    <td className="px-4 py-2.5 text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <FileSpreadsheet className="h-3.5 w-3.5 text-text-muted" />
                        {h.arquivo_nome ?? 'Sem nome'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-text-muted">{vendedorNome(h.vendedor)}</td>
                    <td className="px-4 py-2.5 text-right font-medium text-text">
                      {h.total_linhas}
                    </td>
                    <td className="px-4 py-2.5 text-right text-sky-700">{h.adicionados}</td>
                    <td className="px-4 py-2.5 text-right text-amber-700">{h.atualizados}</td>
                    <td className="px-4 py-2.5 text-right text-red-700">{h.problematicos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
