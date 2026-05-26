export type Vendedor = {
  id_vendedor: string
  nome: string
  role: 'vendedor' | 'gerente'
  ativo: boolean
  created_at: string
}

export type ClienteEquipamento = {
  id_cliente_equipamento: string
  cod_contrato: string | null
  cliente_nome: string
  celular: string | null
  equipamento: string
  periodicidade: '6 meses' | '1 ano' | '2 anos'
  data_compra: string | null
  ultima_troca_refil: string | null
  data_vencimento: string | null
  importado_em: string
  updated_at: string
}

export type ContatoStatus =
  | 'Em Contato'
  | 'Trocado'
  | 'Sem Interesse'
  | 'Inválido'
  | 'Agendado'

export type Contato = {
  id_contato: string
  id_cliente_equipamento: string
  id_vendedor: string
  data_contato: string
  status: ContatoStatus
  proximo_retorno: string | null
  observacao: string | null
  valor_fechado: number | null
  created_at: string
}

export type ClienteStatusAtual = ClienteEquipamento & {
  id_vendedor: string | null
  vendedor_nome: string | null
  primeiro_contato: string | null
  protecao_ate: string | null
  protecao_ativa: boolean | null
  status_atual: ContatoStatus | null
  proximo_retorno: string | null
  observacao: string | null
  valor_fechado: number | null
}

export type UrgenciaCliente = 'vencido' | 'proximo' | 'em_dia'

export function calcularUrgencia(
  dataVencimento: string | null
): { urgencia: UrgenciaCliente; dias: number } {
  if (!dataVencimento) return { urgencia: 'em_dia', dias: 0 }
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const venc = new Date(dataVencimento)
  venc.setHours(0, 0, 0, 0)
  const diffMs = venc.getTime() - hoje.getTime()
  const dias = Math.round(diffMs / (1000 * 60 * 60 * 24))
  if (dias < 0) return { urgencia: 'vencido', dias: Math.abs(dias) }
  if (dias <= 30) return { urgencia: 'proximo', dias }
  return { urgencia: 'em_dia', dias }
}
