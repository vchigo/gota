'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

export default function VoltarBotao() {
  const router = useRouter()

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex items-center gap-1 text-sm text-text-muted transition-colors hover:text-text"
    >
      <ArrowLeft className="h-4 w-4" />
      Voltar
    </button>
  )
}
