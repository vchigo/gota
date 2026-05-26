'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Search,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Users as UsersIcon,
  Check,
} from 'lucide-react'
import ClienteCard from '@/components/ClienteCard'
import { calcularUrgencia, type ClienteStatusAtual } from '@/lib/types'

type StatusFilter = 'todos' | 'vencido' | 'proximo' | 'em_dia' | 'contatados'
type PeriodicidadeFilter = 'todas' | '6 meses' | '1 ano' | '2 anos'
type Ordenacao = 'urgencia' | 'az' | 'za' | 'recente'

interface VendedorOpcao {
  id_vendedor: string
  nome: string
}

interface ClientesListProps {
  clientes: ClienteStatusAtual[]
  statusInicial?: StatusFilter
  vendedores?: VendedorOpcao[]
  isGerente?: boolean
}

const PAGE_SIZES = [12, 24, 48, 96]
const DEFAULT_PAGE_SIZE = 24

const SEM_VENDEDOR = '__sem_vendedor__'

export default function ClientesList({
  clientes,
  statusInicial = 'todos',
  vendedores = [],
  isGerente = false,
}: ClientesListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const listStartRef = useRef<HTMLDivElement>(null)

  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState<StatusFilter>(statusInicial)
  const [periodicidade, setPeriodicidade] = useState<PeriodicidadeFilter>('todas')
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('urgencia')
  const [vendedoresSelecionados, setVendedoresSelecionados] = useState<string[]>([])
  const [vendedorMenuOpen, setVendedorMenuOpen] = useState(false)
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE)
  const [page, setPage] = useState(1)

  useEffect(() => {
    setStatus(statusInicial)
    setPage(1)
  }, [statusInicial])

  const algumFiltro =
    busca !== '' ||
    status !== 'todos' ||
    periodicidade !== 'todas' ||
    ordenacao !== 'urgencia' ||
    vendedoresSelecionados.length > 0

  const limparFiltros = () => {
    setBusca('')
    setStatus('todos')
    setPeriodicidade('todas')
    setOrdenacao('urgencia')
    setVendedoresSelecionados([])
    setPage(1)
    if (searchParams.get('status')) {
      router.push('/')
    }
  }

  const handleStatusChange = (next: StatusFilter) => {
    setStatus(next)
    setPage(1)
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'todos') params.delete('status')
    else params.set('status', next)
    const qs = params.toString()
    router.push(qs ? `/?${qs}` : '/')
  }

  const toggleVendedor = (id: string) => {
    setVendedoresSelecionados(prev =>
      prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]
    )
    setPage(1)
  }

  const filtrados = useMemo(() => {
    const buscaLower = busca.toLowerCase().trim()
    const list = clientes.filter(c => {
      if (buscaLower && !c.cliente_nome.toLowerCase().includes(buscaLower)) return false
      if (periodicidade !== 'todas' && c.periodicidade !== periodicidade) return false

      // Regra: por padrão, esconde clientes já contatados.
      // Só aparecem quando o status do filtro for "contatados".
      if (status === 'contatados') {
        if (!c.primeiro_contato) return false
      } else {
        if (c.primeiro_contato) return false
        if (status !== 'todos') {
          const { urgencia } = calcularUrgencia(c.data_vencimento)
          if (urgencia !== status) return false
        }
      }

      if (isGerente && vendedoresSelecionados.length > 0) {
        const semVendedor = vendedoresSelecionados.includes(SEM_VENDEDOR)
        if (c.id_vendedor) {
          if (!vendedoresSelecionados.includes(c.id_vendedor)) return false
        } else {
          if (!semVendedor) return false
        }
      }

      return true
    })

    const sorted = [...list]
    if (ordenacao === 'az') sorted.sort((a, b) => a.cliente_nome.localeCompare(b.cliente_nome))
    else if (ordenacao === 'za')
      sorted.sort((a, b) => b.cliente_nome.localeCompare(a.cliente_nome))
    else if (ordenacao === 'recente')
      sorted.sort((a, b) => (b.importado_em ?? '').localeCompare(a.importado_em ?? ''))
    else
      sorted.sort((a, b) => {
        const da = a.data_vencimento ?? '9999-12-31'
        const db = b.data_vencimento ?? '9999-12-31'
        return da.localeCompare(db)
      })

    return sorted
  }, [busca, status, periodicidade, ordenacao, clientes, vendedoresSelecionados, isGerente])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / pageSize))
  const paginaAtual = Math.min(page, totalPaginas)
  const inicio = (paginaAtual - 1) * pageSize
  const visiveis = filtrados.slice(inicio, inicio + pageSize)

  const handlePageSize = (n: number) => {
    setPageSize(n)
    setPage(1)
  }

  const goToPage = (nextPage: number) => {
    setPage(nextPage)
    window.requestAnimationFrame(() => {
      listStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const vendedorLabel = (() => {
    if (vendedoresSelecionados.length === 0) return 'Todos'
    if (vendedoresSelecionados.length === 1) {
      const id = vendedoresSelecionados[0]
      if (id === SEM_VENDEDOR) return 'Sem vendedor'
      return vendedores.find(v => v.id_vendedor === id)?.nome ?? '1 selecionado'
    }
    return `${vendedoresSelecionados.length} selecionados`
  })()

  return (
    <section ref={listStartRef} className="space-y-5">
      <div className="rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className={isGerente ? 'md:col-span-3' : 'md:col-span-4'}>
            <label htmlFor="busca" className="mb-1 block text-xs font-medium text-text-muted">
              Buscar cliente
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                id="busca"
                type="text"
                value={busca}
                onChange={e => {
                  setBusca(e.target.value)
                  setPage(1)
                }}
                placeholder="Nome do cliente..."
                className="block w-full rounded-md border border-border bg-white py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className={isGerente ? 'md:col-span-2' : 'md:col-span-3'}>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-text-muted">
              Status
            </label>
            <select
              id="status"
              value={status}
              onChange={e => handleStatusChange(e.target.value as StatusFilter)}
              className="block w-full rounded-md border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="todos">Todos (sem contato)</option>
              <option value="vencido">Vencido</option>
              <option value="proximo">Próximo (30 dias)</option>
              <option value="em_dia">Em dia</option>
              <option value="contatados">Contatados</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="periodicidade"
              className="mb-1 block text-xs font-medium text-text-muted"
            >
              Periodicidade
            </label>
            <select
              id="periodicidade"
              value={periodicidade}
              onChange={e => {
                setPeriodicidade(e.target.value as PeriodicidadeFilter)
                setPage(1)
              }}
              className="block w-full rounded-md border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="todas">Todas</option>
              <option value="6 meses">6 meses</option>
              <option value="1 ano">1 ano</option>
              <option value="2 anos">2 anos</option>
            </select>
          </div>

          {isGerente && (
            <div className="md:col-span-2 relative">
              <label className="mb-1 block text-xs font-medium text-text-muted">Vendedor</label>
              <button
                type="button"
                onClick={() => setVendedorMenuOpen(o => !o)}
                className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-white px-3 py-2 text-left text-sm hover:border-primary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                aria-haspopup="listbox"
                aria-expanded={vendedorMenuOpen}
              >
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <UsersIcon className="h-4 w-4 flex-shrink-0 text-text-muted" aria-hidden />
                  <span className="truncate">{vendedorLabel}</span>
                </span>
                <ChevronRight
                  className={`h-4 w-4 text-text-muted transition-transform ${
                    vendedorMenuOpen ? 'rotate-90' : ''
                  }`}
                  aria-hidden
                />
              </button>
              {vendedorMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setVendedorMenuOpen(false)}
                    aria-hidden
                  />
                  <div
                    role="listbox"
                    aria-multiselectable="true"
                    className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-border bg-card py-1 shadow-card-hover"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={vendedoresSelecionados.includes(SEM_VENDEDOR)}
                      onClick={() => toggleVendedor(SEM_VENDEDOR)}
                      className="flex w-full min-w-0 items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span
                        className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border ${
                          vendedoresSelecionados.includes(SEM_VENDEDOR)
                            ? 'border-primary bg-primary text-white'
                            : 'border-border'
                        }`}
                      >
                        {vendedoresSelecionados.includes(SEM_VENDEDOR) && (
                          <Check className="h-3 w-3" />
                        )}
                      </span>
                      <span className="min-w-0 truncate">Sem vendedor</span>
                    </button>
                    {vendedores.map(v => {
                      const checked = vendedoresSelecionados.includes(v.id_vendedor)
                      return (
                        <button
                          key={v.id_vendedor}
                          type="button"
                          role="option"
                          aria-selected={checked}
                          onClick={() => toggleVendedor(v.id_vendedor)}
                          className="flex w-full min-w-0 items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <span
                            className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-primary bg-primary text-white'
                                : 'border-border'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span className="min-w-0 truncate">{v.nome}</span>
                        </button>
                      )
                    })}
                    {vendedores.length === 0 && (
                      <p className="px-3 py-2 text-xs text-text-muted">
                        Nenhum vendedor ativo.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          <div className={isGerente ? 'md:col-span-3' : 'md:col-span-3'}>
            <label
              htmlFor="ordenacao"
              className="mb-1 block text-xs font-medium text-text-muted"
            >
              Ordenar
            </label>
            <select
              id="ordenacao"
              value={ordenacao}
              onChange={e => {
                setOrdenacao(e.target.value as Ordenacao)
                setPage(1)
              }}
              className="block w-full rounded-md border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="urgencia">Mais urgente primeiro</option>
              <option value="az">A → Z</option>
              <option value="za">Z → A</option>
              <option value="recente">Mais recentes</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" aria-hidden />
            {filtrados.length} {filtrados.length === 1 ? 'cliente' : 'clientes'}
          </span>
          {algumFiltro && (
            <button
              type="button"
              onClick={limparFiltros}
              className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-text-muted">
          {status === 'todos'
            ? 'Nenhum cliente sem contato disponível. Use o card "Contatados" para ver os clientes em atendimento.'
            : 'Nenhum cliente encontrado com os filtros atuais.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visiveis.map((cliente, idx) => (
              <ClienteCard
                key={cliente.id_cliente_equipamento}
                cliente={cliente}
                index={idx}
              />
            ))}
          </div>

          <nav
            aria-label="Paginação"
            className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-sm shadow-card sm:flex-row"
          >
            <div className="flex items-center gap-2 text-text-muted">
              <label htmlFor="pageSize" className="text-xs">
                Mostrar
              </label>
              <select
                id="pageSize"
                value={pageSize}
                onChange={e => handlePageSize(Number(e.target.value))}
                className="rounded-md border border-border bg-white px-2 py-1 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {PAGE_SIZES.map(n => (
                  <option key={n} value={n}>
                    {n} por página
                  </option>
                ))}
              </select>
              <span className="text-xs">
                {inicio + 1}–{Math.min(inicio + pageSize, filtrados.length)} de{' '}
                {filtrados.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goToPage(Math.max(1, paginaAtual - 1))}
                disabled={paginaAtual <= 1}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-xs font-medium text-text disabled:cursor-not-allowed disabled:opacity-50 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </button>
              <span className="px-2 text-xs text-text-muted">
                Página {paginaAtual} de {totalPaginas}
              </span>
              <button
                type="button"
                onClick={() => goToPage(Math.min(totalPaginas, paginaAtual + 1))}
                disabled={paginaAtual >= totalPaginas}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-xs font-medium text-text disabled:cursor-not-allowed disabled:opacity-50 hover:bg-slate-50"
              >
                Próxima
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </nav>
        </>
      )}
    </section>
  )
}
