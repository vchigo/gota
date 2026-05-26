'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Settings, Users } from 'lucide-react'

interface SettingsMenuProps {
  isGerente: boolean
}

export default function SettingsMenu({ isGerente }: SettingsMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  if (!isGerente) {
    return null
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="inline-flex items-center justify-center rounded-md p-1.5 text-text-muted transition-colors hover:bg-slate-100 hover:text-text"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Configurações"
        title="Configurações"
      >
        <Settings className="h-4 w-4" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-lg border border-border bg-card shadow-card-hover"
        >
          <Link
            href="/usuarios"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-text transition-colors hover:bg-slate-50"
          >
            <Users className="h-4 w-4 text-text-muted" aria-hidden />
            Controle de usuários
          </Link>
        </div>
      )}
    </div>
  )
}
