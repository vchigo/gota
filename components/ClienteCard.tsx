'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Phone, Calendar } from 'lucide-react'
import StatusBadge from '@/components/StatusBadge'
import ProtecaoBadge from '@/components/ProtecaoBadge'
import { calcularUrgencia, type ClienteStatusAtual } from '@/lib/types'

interface ClienteCardProps {
  cliente: ClienteStatusAtual
  index?: number
}

function formatDate(value: string | null) {
  if (!value) return '-'
  const d = new Date(value)
  return new Date(d.getTime() + d.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR')
}

const borderByUrgencia = {
  vencido: 'border-l-danger',
  proximo: 'border-l-warning',
  em_dia: 'border-l-success',
}

export default function ClienteCard({ cliente, index = 0 }: ClienteCardProps) {
  const { urgencia, dias } = calcularUrgencia(cliente.data_vencimento)
  const jaContatado = Boolean(cliente.primeiro_contato)

  const borderClass = jaContatado ? 'border-l-primary' : borderByUrgencia[urgencia]
  const bgClass = jaContatado ? 'bg-primary-light/30' : 'bg-card'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
    >
      <Link
        href={`/clientes/${cliente.id_cliente_equipamento}`}
        className={`group block rounded-xl border border-border border-l-4 p-5 shadow-card transition-shadow hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${borderClass} ${bgClass}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-text group-hover:text-primary">
              {cliente.cliente_nome}
            </h3>
            <p className="mt-0.5 truncate text-sm text-text-muted">{cliente.equipamento}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Calendar className="h-3.5 w-3.5" aria-hidden />
                Vence em {formatDate(cliente.data_vencimento)}
              </span>
              {cliente.celular && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  {cliente.celular}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-shrink-0 flex-col items-end gap-2 whitespace-nowrap">
            <StatusBadge urgencia={urgencia} dias={dias} />
            <ProtecaoBadge
              protecaoAtiva={cliente.protecao_ativa}
              protecaoAte={cliente.protecao_ate}
              vendedorNome={cliente.vendedor_nome}
            />
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
