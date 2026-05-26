'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Check, X, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'

interface HeaderProfileProps {
  nomeAtual: string
}

function calcInitials(nome: string) {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(s => s[0]?.toUpperCase() ?? '')
    .join('')
}

export default function HeaderProfile({ nomeAtual }: HeaderProfileProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(nomeAtual)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setValue(nomeAtual)
  }, [nomeAtual])

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const startEdit = () => {
    setValue(nomeAtual)
    setEditing(true)
  }

  const cancel = () => {
    setValue(nomeAtual)
    setEditing(false)
  }

  const confirm = async () => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast('Nome não pode ficar vazio.', 'error')
      return
    }
    if (trimmed === nomeAtual) {
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: trimmed }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Falha ao salvar.')
      }
      toast('Perfil atualizado.', 'success')
      setEditing(false)
      router.refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      confirm()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    }
  }

  if (editing) {
    return (
      <div className="hidden items-center gap-1 sm:flex">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-xs font-semibold text-primary">
          {calcInitials(value) || '?'}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={value}
          maxLength={120}
          onChange={e => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={saving}
          className="w-40 rounded-md border border-border bg-white px-2 py-1 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <button
          type="button"
          onClick={confirm}
          disabled={saving}
          className="rounded-md p-1.5 text-success transition-colors hover:bg-green-50 disabled:opacity-60"
          aria-label="Confirmar alteração"
          title="Confirmar"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={cancel}
          disabled={saving}
          className="rounded-md p-1.5 text-danger transition-colors hover:bg-red-50 disabled:opacity-60"
          aria-label="Cancelar"
          title="Cancelar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="group hidden items-center gap-2 sm:flex">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-xs font-semibold text-primary">
        {calcInitials(nomeAtual) || '?'}
      </div>
      <span className="max-w-40 truncate text-sm font-medium text-text">{nomeAtual}</span>
      <button
        type="button"
        onClick={startEdit}
        className="rounded-md p-1 text-text-muted opacity-0 transition-opacity hover:bg-slate-100 hover:text-text group-hover:opacity-100 focus:opacity-100"
        aria-label="Editar nome"
        title="Editar nome"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
