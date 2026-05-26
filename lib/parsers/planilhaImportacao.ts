export type PlanilhaRow = {
  cliente_nome: string
  celular: string | null
  equipamento: string
  periodicidade: string
  data_compra: Date | null
  ultima_troca_refil: Date | null
}

export type ParseError = {
  linha: number
  motivo: string
}

export type ParseResult = {
  rows: PlanilhaRow[]
  errors: ParseError[]
}

export function parseExcelSerial(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    return new Date((value - 25569) * 86400 * 1000)
  }
  if (typeof value === 'string') {
    const d = new Date(value)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

export function normalizePeriodicidade(raw: string): string {
  const s = raw.trim()
  if (/6\s*meses?/i.test(s)) return '6 meses'
  if (/1\s*ano/i.test(s)) return '1 ano'
  if (/2\s*anos?/i.test(s)) return '2 anos'
  return s
}

type ColumnMap = {
  colCliente: number
  colEquipamento: number
  colPeriodicidade: number
  colDataCompra: number
  colUltimaTroca: number
  colCelular: number
}

function detectColumns(headers: unknown[]): ColumnMap {
  const h = headers.map(hdr => (typeof hdr === 'string' ? hdr.toLowerCase().trim() : ''))
  return {
    colCliente: h.findIndex(v => v.includes('cliente') || v.includes('nome')),
    colEquipamento: h.findIndex(
      v => v.includes('equipamento') || v.includes('aparelho') || v.includes('produto')
    ),
    colPeriodicidade: h.findIndex(
      v => v.includes('obsativo') || v.includes('periodicidade') || v.includes('periodo')
    ),
    colDataCompra: h.findIndex(
      v => v.includes('datacompra') || v.includes('data_compra') || v.includes('compra')
    ),
    colUltimaTroca: h.findIndex(
      v =>
        v.includes('ultima_troca_de_refil') ||
        v.includes('ultima_troca') ||
        v.includes('ultima troca') ||
        v.includes('refil')
    ),
    colCelular: h.findIndex(
      v => v.includes('celular') || v.includes('telefone') || v.includes('fone')
    ),
  }
}

export function parsePlanilha(rawData: unknown[][]): ParseResult {
  if (rawData.length < 2) {
    return {
      rows: [],
      errors: [{ linha: 0, motivo: 'Planilha vazia ou sem linhas de dados.' }],
    }
  }

  const cols = detectColumns(rawData[0] as unknown[])

  if (cols.colCliente === -1 || cols.colEquipamento === -1 || cols.colPeriodicidade === -1) {
    return {
      rows: [],
      errors: [
        {
          linha: 0,
          motivo:
            'Não foi possível identificar as colunas obrigatórias: Cliente, Equipamento, Periodicidade.',
        },
      ],
    }
  }

  const rows: PlanilhaRow[] = []

  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i] as unknown[]
    if (!row || row.length === 0 || !row[cols.colCliente]) continue

    rows.push({
      cliente_nome: String(row[cols.colCliente]).trim(),
      equipamento: String(row[cols.colEquipamento]).trim(),
      periodicidade: normalizePeriodicidade(String(row[cols.colPeriodicidade] ?? '').trim()),
      celular:
        cols.colCelular >= 0 && row[cols.colCelular]
          ? String(row[cols.colCelular]).trim()
          : null,
      data_compra: cols.colDataCompra >= 0 ? parseExcelSerial(row[cols.colDataCompra]) : null,
      ultima_troca_refil:
        cols.colUltimaTroca >= 0 ? parseExcelSerial(row[cols.colUltimaTroca]) : null,
    })
  }

  return { rows, errors: [] }
}
