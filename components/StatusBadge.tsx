import { AlertCircle, Clock, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import type { UrgenciaCliente } from '@/lib/types'

interface StatusBadgeProps {
  urgencia: UrgenciaCliente
  dias: number
}

export default function StatusBadge({ urgencia, dias }: StatusBadgeProps) {
  if (urgencia === 'vencido') {
    return (
      <Badge variant="danger" icon={AlertCircle}>
        {dias === 0 ? 'Vence hoje' : `${dias} ${dias === 1 ? 'dia' : 'dias'} atrasado`}
      </Badge>
    )
  }
  if (urgencia === 'proximo') {
    return (
      <Badge variant="warning" icon={Clock}>
        {dias === 0 ? 'Vence hoje' : `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
      </Badge>
    )
  }
  return (
    <Badge variant="success" icon={CheckCircle2}>
      Em dia
    </Badge>
  )
}
