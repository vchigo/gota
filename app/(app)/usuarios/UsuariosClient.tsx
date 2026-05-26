'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Pencil,
  UserX,
  UserCheck,
  Shield,
  ShieldCheck,
  Search,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'

export type VendedorRow = {
  id_vendedor: string
  nome: string
  role: 'vendedor' | 'gerente'
  ativo: boolean
  created_at: string
}

interface UsuariosClientProps {
  vendedores: VendedorRow[]
  meuId: string
}

type CreateForm = {
  nome: string
  email: string
  password: string
  role: 'vendedor' | 'gerente'
}

type EditForm = {
  id_vendedor: string
  nome: string
  role: 'vendedor' | 'gerente'
}

type DeleteForm = {
  id_vendedor: string
  nome: string
  modo: 'redirecionar' | 'liberar'
  id_destino: string
}

export default function UsuariosClient({ vendedores, meuId }: UsuariosClientProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState<EditForm | null>(null)
  const [deleteOpen, setDeleteOpen] = useState<DeleteForm | null>(null)
  const [loading, setLoading] = useState(false)
  const [filtroNome, setFiltroNome] = useState('')

  const [createForm, setCreateForm] = useState<CreateForm>({
    nome: '',
    email: '',
    password: '',
    role: 'vendedor',
  })

  const ativos = vendedores.filter(v => v.ativo)
  const outrosAtivos = (excluirId: string) =>
    ativos.filter(v => v.id_vendedor !== excluirId && v.role === 'vendedor')

  // Gerentes no topo (sempre), depois vendedores. Dentro de cada grupo,
  // ordena por nome em ordem decrescente (Z → A).
  const vendedoresOrdenados = useMemo(() => {
    const busca = filtroNome.trim().toLowerCase()
    const filtrados = busca
      ? vendedores.filter(v => v.nome.toLowerCase().includes(busca))
      : vendedores
    return [...filtrados].sort((a, b) => {
      if (a.role !== b.role) return a.role === 'gerente' ? -1 : 1
      return b.nome.localeCompare(a.nome, 'pt-BR')
    })
  }, [vendedores, filtroNome])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao criar usuário.')
      }
      toast('Usuário criado.', 'success')
      setCreateOpen(false)
      setCreateForm({ nome: '', email: '', password: '', role: 'vendedor' })
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editOpen) return
    setLoading(true)
    try {
      const res = await fetch(`/api/usuarios/${editOpen.id_vendedor}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: editOpen.nome, role: editOpen.role }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao atualizar.')
      }
      toast('Usuário atualizado.', 'success')
      setEditOpen(null)
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleReativar = async (v: VendedorRow) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/usuarios/${v.id_vendedor}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ativo: true }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao reativar.')
      }
      toast(`${v.nome} reativado.`, 'success')
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!deleteOpen) return
    setLoading(true)
    try {
      const body: Record<string, unknown> = { modo: deleteOpen.modo }
      if (deleteOpen.modo === 'redirecionar') body.id_destino = deleteOpen.id_destino
      const res = await fetch(`/api/usuarios/${deleteOpen.id_vendedor}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao desativar.')
      }
      toast(`${deleteOpen.nome} desativado.`, 'success')
      setDeleteOpen(null)
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={filtroNome}
            onChange={e => setFiltroNome(e.target.value)}
            placeholder="Filtrar por nome..."
            className="block w-full rounded-md border border-border bg-white py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Novo usuário
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <table className="w-full table-fixed divide-y divide-border">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
            <tr>
              <th className="w-[38%] px-4 py-3">Nome</th>
              <th className="w-[18%] px-4 py-3">Função</th>
              <th className="w-[14%] px-4 py-3">Status</th>
              <th className="w-[30%] px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {vendedoresOrdenados.map(v => {
              const isSelf = v.id_vendedor === meuId
              return (
                <tr key={v.id_vendedor} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 font-medium text-text">
                    <span className="inline-block max-w-full truncate align-bottom" title={v.nome}>
                      {v.nome}
                    </span>
                    {isSelf && (
                      <span className="ml-2 text-xs text-text-muted">(você)</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {v.role === 'gerente' ? (
                      <Badge variant="info" icon={ShieldCheck}>
                        Gerente
                      </Badge>
                    ) : (
                      <Badge variant="neutral" icon={Shield}>
                        Vendedor
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {v.ativo ? (
                      <Badge variant="success">Ativo</Badge>
                    ) : (
                      <Badge variant="danger">Inativo</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setEditOpen({
                            id_vendedor: v.id_vendedor,
                            nome: v.nome,
                            role: v.role,
                          })
                        }
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                        Editar
                      </Button>
                      {v.ativo ? (
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={isSelf || loading}
                          onClick={() =>
                            setDeleteOpen({
                              id_vendedor: v.id_vendedor,
                              nome: v.nome,
                              modo: 'liberar',
                              id_destino: '',
                            })
                          }
                          title={isSelf ? 'Você não pode desativar a si mesmo' : ''}
                        >
                          <UserX className="h-3.5 w-3.5" aria-hidden />
                          Desativar
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={loading}
                          onClick={() => handleReativar(v)}
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden />
                          Reativar
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {vendedoresOrdenados.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-text-muted">
                  {vendedores.length === 0
                    ? 'Nenhum usuário cadastrado.'
                    : 'Nenhum usuário encontrado com esse nome.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo usuário"
        description="O usuário receberá login imediato com a senha definida."
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-text">Nome</label>
            <input
              required
              type="text"
              value={createForm.nome}
              onChange={e => setCreateForm({ ...createForm, nome: e.target.value })}
              className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-text">E-mail</label>
            <input
              required
              type="email"
              value={createForm.email}
              onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
              className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-text">Senha provisória</label>
            <input
              required
              type="text"
              minLength={6}
              value={createForm.password}
              onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
              className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <p className="mt-1 text-xs text-text-muted">Mínimo 6 caracteres.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-text">Função</label>
            <select
              value={createForm.role}
              onChange={e =>
                setCreateForm({ ...createForm, role: e.target.value as 'vendedor' | 'gerente' })
              }
              className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="vendedor">Vendedor</option>
              <option value="gerente">Gerente</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              variant="secondary"
              type="button"
              onClick={() => setCreateOpen(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={loading}>
              Criar usuário
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit */}
      <Modal
        open={!!editOpen}
        onClose={() => setEditOpen(null)}
        title="Editar usuário"
        size="md"
      >
        {editOpen && (
          <form onSubmit={handleEdit} className="space-y-4 p-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-text">Nome</label>
              <input
                required
                type="text"
                value={editOpen.nome}
                onChange={e => setEditOpen({ ...editOpen, nome: e.target.value })}
                className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-text">Função</label>
              <select
                value={editOpen.role}
                onChange={e =>
                  setEditOpen({ ...editOpen, role: e.target.value as 'vendedor' | 'gerente' })
                }
                className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="vendedor">Vendedor</option>
                <option value="gerente">Gerente</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setEditOpen(null)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={loading}>
                Salvar alterações
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete */}
      <Modal
        open={!!deleteOpen}
        onClose={() => setDeleteOpen(null)}
        title="Desativar usuário"
        description={
          deleteOpen
            ? `${deleteOpen.nome} será desativado e não conseguirá mais fazer login.`
            : ''
        }
        size="md"
      >
        {deleteOpen && (
          <form onSubmit={handleDelete} className="space-y-4 p-5">
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium text-text">
                O que fazer com os clientes deste vendedor?
              </legend>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  deleteOpen.modo === 'redirecionar'
                    ? 'border-primary bg-sky-50/60 ring-1 ring-primary/40'
                    : 'border-border hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="modo"
                  value="redirecionar"
                  checked={deleteOpen.modo === 'redirecionar'}
                  onChange={() =>
                    setDeleteOpen({ ...deleteOpen, modo: 'redirecionar' })
                  }
                  className="mt-1"
                />
                <div className="text-sm">
                  <p className="font-medium text-text">Redirecionar para outro vendedor</p>
                  <p className="text-text-muted">
                    Mantém o histórico de contatos; a proteção dos clientes passa para o
                    vendedor escolhido.
                  </p>
                </div>
              </label>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  deleteOpen.modo === 'liberar'
                    ? 'border-primary bg-sky-50/60 ring-1 ring-primary/40'
                    : 'border-border hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="modo"
                  value="liberar"
                  checked={deleteOpen.modo === 'liberar'}
                  onChange={() =>
                    setDeleteOpen({ ...deleteOpen, modo: 'liberar', id_destino: '' })
                  }
                  className="mt-1"
                />
                <div className="text-sm">
                  <p className="font-medium text-text">Liberar para todos os vendedores</p>
                  <p className="text-text-muted">
                    Apaga todos os contatos do vendedor; os clientes ficam disponíveis para
                    qualquer outro vendedor abordar.
                  </p>
                </div>
              </label>
            </fieldset>

            {deleteOpen.modo === 'redirecionar' && (
              <div>
                <label className="mb-1 block text-sm font-medium text-text">
                  Vendedor de destino
                </label>
                <select
                  required
                  value={deleteOpen.id_destino}
                  onChange={e =>
                    setDeleteOpen({ ...deleteOpen, id_destino: e.target.value })
                  }
                  className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Selecione...</option>
                  {outrosAtivos(deleteOpen.id_vendedor).map(v => (
                    <option key={v.id_vendedor} value={v.id_vendedor}>
                      {v.nome}
                    </option>
                  ))}
                </select>
                {outrosAtivos(deleteOpen.id_vendedor).length === 0 && (
                  <p className="mt-1 text-xs text-danger">
                    Nenhum outro vendedor ativo. Escolha &quot;liberar&quot; ou crie outro
                    vendedor antes.
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setDeleteOpen(null)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                type="submit"
                loading={loading}
                disabled={
                  deleteOpen.modo === 'redirecionar' && !deleteOpen.id_destino
                }
              >
                Confirmar desativação
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  )
}
