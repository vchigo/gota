'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

interface PerfilModalProps {
  open: boolean
  onClose: () => void
  nomeAtual: string
}

export default function PerfilModal({ open, onClose, nomeAtual }: PerfilModalProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [nome, setNome] = useState(nomeAtual)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) setNome(nomeAtual)
  }, [open, nomeAtual])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao salvar.')
      }
      toast('Perfil atualizado.', 'success')
      onClose()
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Alterar perfil" size="sm">
      <form onSubmit={handleSave} className="space-y-4 p-5">
        <div>
          <label htmlFor="perfil-nome" className="mb-1 block text-sm font-medium text-text">
            Nome
          </label>
          <input
            id="perfil-nome"
            type="text"
            required
            value={nome}
            onChange={e => setNome(e.target.value)}
            className="block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} type="button" disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" loading={loading}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
