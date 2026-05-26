'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Unlock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface Props {
  clienteId: string
  clienteNome: string
}

export default function RemoverProtecaoBotao({ clienteId, clienteNome }: Props) {
  const router = useRouter()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleConfirm = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/protecao', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_cliente_equipamento: clienteId }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao remover proteção.')
      }
      toast('Proteção removida.', 'success')
      setOpen(false)
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro ao remover.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setOpen(true)
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={handleOpen}>
        <Unlock className="h-3.5 w-3.5" aria-hidden />
        Remover restrição
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Remover restrição"
        description={`Cliente: ${clienteNome}`}
      >
        <div className="space-y-4 p-5">
          <p className="text-sm text-text">
            Ao remover a restrição, todos os contatos registrados para este cliente serão
            excluídos. Outros vendedores poderão registrar novos contatos. Esta ação não pode
            ser desfeita.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button variant="danger" loading={loading} onClick={handleConfirm}>
              Confirmar remoção
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
