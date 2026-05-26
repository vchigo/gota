'use client'

import { motion } from 'framer-motion'
import {
  CalendarCheck,
  PhoneMissed,
  XCircle,
  MessageCircle,
  RefreshCw,
  PhoneCall,
} from 'lucide-react'
import type { ContatoStatus } from '@/lib/types'

export type TimelineItem = {
  id: string
  data_contato: string
  status: ContatoStatus
  observacao: string | null
  valor_fechado: number | null
  proximo_retorno: string | null
  vendedor_nome: string | null
}

const statusMap: Record<
  ContatoStatus,
  { icon: typeof CalendarCheck; bg: string; text: string; ring: string; label: string }
> = {
  Agendado: {
    icon: CalendarCheck,
    bg: 'bg-green-50',
    text: 'text-green-700',
    ring: 'ring-green-200',
    label: 'Agendado',
  },
  Trocado: {
    icon: RefreshCw,
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    ring: 'ring-sky-200',
    label: 'Trocado',
  },
  'Em Contato': {
    icon: PhoneCall,
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-200',
    label: 'Em Contato',
  },
  'Sem Interesse': {
    icon: XCircle,
    bg: 'bg-red-50',
    text: 'text-red-700',
    ring: 'ring-red-200',
    label: 'Sem Interesse',
  },
  Inválido: {
    icon: PhoneMissed,
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    ring: 'ring-slate-200',
    label: 'Inválido',
  },
}

function formatDate(value: string | null) {
  if (!value) return '-'
  const d = new Date(value)
  return new Date(d.getTime() + d.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR')
}

interface ContatoTimelineProps {
  items: TimelineItem[]
}

export default function ContatoTimeline({ items }: ContatoTimelineProps) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-slate-50/60 p-6 text-sm text-text-muted">
        <MessageCircle className="h-5 w-5 text-slate-400" aria-hidden />
        Nenhum contato registrado ainda.
      </div>
    )
  }

  return (
    <ol className="relative space-y-4 border-l border-border pl-6">
      {items.map((item, idx) => {
        const cfg = statusMap[item.status] ?? statusMap['Em Contato']
        const Icon = cfg.icon
        return (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.06, ease: 'easeOut' }}
            className="relative"
          >
            <span
              className={`absolute -left-[34px] flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white ${cfg.bg} ${cfg.text} ${cfg.ring}`}
              aria-hidden
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-xl border border-border bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-semibold ${cfg.text}`}>{cfg.label}</span>
                  {item.vendedor_nome && (
                    <span className="text-sm text-text-muted">· {item.vendedor_nome}</span>
                  )}
                </div>
                <time className="text-xs font-medium text-text-muted">
                  {formatDate(item.data_contato)}
                </time>
              </div>
              {(item.observacao || item.valor_fechado || item.proximo_retorno) && (
                <dl className="mt-3 space-y-1 text-sm text-text">
                  {item.observacao && (
                    <p className="text-text-muted">
                      <span className="font-medium text-text">Obs:</span> {item.observacao}
                    </p>
                  )}
                  {item.valor_fechado !== null && item.valor_fechado !== undefined && (
                    <p className="text-text-muted">
                      <span className="font-medium text-text">Valor fechado:</span>{' '}
                      R$ {item.valor_fechado.toFixed(2)}
                    </p>
                  )}
                  {item.proximo_retorno && (
                    <p className="text-text-muted">
                      <span className="font-medium text-text">Próximo retorno:</span>{' '}
                      {formatDate(item.proximo_retorno)}
                    </p>
                  )}
                </dl>
              )}
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}
