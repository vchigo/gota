'use client'

import { useState } from 'react'
import { PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import ContatoModal from '@/components/ContatoModal'

interface Props {
  clienteId: string
  clienteNome: string
}

export default function RegistrarContatoBotao({ clienteId, clienteNome }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)} size="md">
        <PlusCircle className="h-4 w-4" aria-hidden />
        Registrar contato
      </Button>
      <ContatoModal
        open={open}
        onClose={() => setOpen(false)}
        clienteId={clienteId}
        clienteNome={clienteNome}
      />
    </>
  )
}
