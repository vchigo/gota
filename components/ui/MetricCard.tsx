'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Clock,
  CheckCircle2,
  Phone,
  Users,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'

export type MetricIcon =
  | 'alert-circle'
  | 'clock'
  | 'check-circle'
  | 'phone'
  | 'users'
  | 'trending-up'

const iconMap: Record<MetricIcon, LucideIcon> = {
  'alert-circle': AlertCircle,
  clock: Clock,
  'check-circle': CheckCircle2,
  phone: Phone,
  users: Users,
  'trending-up': TrendingUp,
}

type MetricTone = 'danger' | 'warning' | 'success' | 'primary' | 'neutral'

const tones: Record<MetricTone, { icon: string; ring: string; value: string }> = {
  danger: {
    icon: 'bg-red-50 text-red-600',
    ring: 'ring-red-100',
    value: 'text-red-700',
  },
  warning: {
    icon: 'bg-amber-50 text-amber-600',
    ring: 'ring-amber-100',
    value: 'text-amber-700',
  },
  success: {
    icon: 'bg-green-50 text-green-600',
    ring: 'ring-green-100',
    value: 'text-green-700',
  },
  primary: {
    icon: 'bg-sky-50 text-sky-700',
    ring: 'ring-sky-100',
    value: 'text-sky-800',
  },
  neutral: {
    icon: 'bg-slate-100 text-slate-600',
    ring: 'ring-slate-200',
    value: 'text-slate-800',
  },
}

interface MetricCardProps {
  label: string
  value: number | string
  icon: MetricIcon
  tone?: MetricTone
  hint?: string
  index?: number
  href?: string
  active?: boolean
}

export function MetricCard({
  label,
  value,
  icon,
  tone = 'primary',
  hint,
  index = 0,
  href,
  active = false,
}: MetricCardProps) {
  const palette = tones[tone]
  const Icon = iconMap[icon]

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</p>
        <div className={`flex-shrink-0 rounded-lg p-2.5 ${palette.icon}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      </div>
      <p className={`mt-2 text-3xl font-semibold ${palette.value}`}>{value}</p>
      <p className="mt-auto pt-2 text-xs text-text-muted">{hint ?? '\u00A0'}</p>
    </div>
  )

  const baseClass = `block h-full min-h-[140px] rounded-xl border bg-card p-5 shadow-card ring-1 transition-shadow ${palette.ring} ${
    active ? 'border-primary ring-2 ring-primary/30' : 'border-border'
  } ${href ? 'cursor-pointer hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary' : ''}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: 'easeOut' }}
      className="h-full"
    >
      {href ? (
        <Link href={href} className={baseClass} aria-pressed={active}>
          {content}
        </Link>
      ) : (
        <div className={baseClass}>{content}</div>
      )}
    </motion.div>
  )
}
