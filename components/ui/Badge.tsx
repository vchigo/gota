import { type LucideIcon } from 'lucide-react'

export type BadgeVariant =
  | 'danger'
  | 'warning'
  | 'success'
  | 'info'
  | 'neutral'
  | 'primary'

const variants: Record<BadgeVariant, string> = {
  danger: 'bg-red-50 text-red-700 ring-red-200',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  success: 'bg-green-50 text-green-700 ring-green-200',
  info: 'bg-sky-50 text-sky-700 ring-sky-200',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  primary: 'bg-sky-100 text-sky-800 ring-sky-200',
}

interface BadgeProps {
  variant?: BadgeVariant
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'neutral', icon: Icon, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${variants[variant]} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  )
}
