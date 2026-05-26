'use client'

import { motion } from 'framer-motion'

interface CicloProgressBarProps {
  ultimaTroca: string | null
  vencimento: string | null
}

function diffDays(a: Date, b: Date) {
  const ms = b.getTime() - a.getTime()
  return Math.round(ms / (1000 * 60 * 60 * 24))
}

export default function CicloProgressBar({ ultimaTroca, vencimento }: CicloProgressBarProps) {
  if (!ultimaTroca || !vencimento) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-text-muted">
        Ciclo indisponível — última troca ou vencimento não informados.
      </div>
    )
  }

  const inicio = new Date(ultimaTroca)
  const fim = new Date(vencimento)
  const hoje = new Date()
  inicio.setHours(0, 0, 0, 0)
  fim.setHours(0, 0, 0, 0)
  hoje.setHours(0, 0, 0, 0)

  const total = Math.max(diffDays(inicio, fim), 1)
  const passados = diffDays(inicio, hoje)
  const restantes = diffDays(hoje, fim)
  const pct = Math.max(0, Math.min(100, Math.round((passados / total) * 100)))

  let barColor = 'bg-sky-500'
  let track = 'bg-sky-100'
  if (pct >= 90) {
    barColor = 'bg-red-500'
    track = 'bg-red-100'
  } else if (pct >= 70) {
    barColor = 'bg-amber-500'
    track = 'bg-amber-100'
  }

  const tooltip =
    restantes < 0
      ? `${Math.abs(restantes)} dia(s) atrasado`
      : restantes === 0
        ? 'Vence hoje'
        : `${restantes} dia(s) restantes`

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-text">Ciclo do refil</span>
        <span className="text-text-muted">{pct}% percorrido · {tooltip}</span>
      </div>
      <div
        className={`h-2.5 w-full overflow-hidden rounded-full ${track}`}
        title={tooltip}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={`h-full ${barColor}`}
        />
      </div>
    </div>
  )
}
