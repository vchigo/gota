import { Lock } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'

interface ProtecaoBadgeProps {
  protecaoAtiva: boolean | null
  protecaoAte: string | null
  vendedorNome: string | null
}

export default function ProtecaoBadge({
  protecaoAtiva,
  protecaoAte,
  vendedorNome,
}: ProtecaoBadgeProps) {
  if (protecaoAtiva && vendedorNome) {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const limite = protecaoAte ? new Date(protecaoAte) : new Date()
    limite.setHours(0, 0, 0, 0)
    const diasRestantes = Math.ceil((limite.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

    return (
      <span
        className="inline-flex items-center"
        title={`Restrito a ${vendedorNome} — ${diasRestantes > 0 ? diasRestantes : 0} dias restantes`}
      >
        <Badge variant="neutral" icon={Lock}>
          {vendedorNome}
        </Badge>
      </span>
    )
  }

  return null
}
