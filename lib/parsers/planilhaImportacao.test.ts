import { describe, it, expect } from 'vitest'
import {
  parseExcelSerial,
  normalizePeriodicidade,
  parsePlanilha,
} from './planilhaImportacao'

describe('parseExcelSerial', () => {
  it('converts Excel serial number to Date at UTC midnight', () => {
    // 44927 = 2023-01-01 (verified: (44927-25569)*86400000 = 1672531200000 = 2023-01-01T00:00:00Z)
    const result = parseExcelSerial(44927)
    expect(result).toBeInstanceOf(Date)
    expect(result!.getUTCFullYear()).toBe(2023)
    expect(result!.getUTCMonth()).toBe(0)
    expect(result!.getUTCDate()).toBe(1)
  })

  it('returns null for null', () => {
    expect(parseExcelSerial(null)).toBeNull()
  })

  it('returns null for undefined', () => {
    expect(parseExcelSerial(undefined)).toBeNull()
  })

  it('returns null for empty string', () => {
    expect(parseExcelSerial('')).toBeNull()
  })

  it('parses an ISO date string', () => {
    const result = parseExcelSerial('2023-06-15')
    expect(result).toBeInstanceOf(Date)
    expect(result!.getUTCFullYear()).toBe(2023)
  })

  it('returns null for an invalid date string', () => {
    expect(parseExcelSerial('not a date')).toBeNull()
  })
})

describe('normalizePeriodicidade', () => {
  it.each([
    ['6 meses', '6 meses'],
    ['6meses', '6 meses'],
    ['6 Meses', '6 meses'],
    ['6 MESES', '6 meses'],
    ['6 mese', '6 meses'],
  ])('normalizes "%s" → "6 meses"', (input, expected) => {
    expect(normalizePeriodicidade(input)).toBe(expected)
  })

  it.each([
    ['1 ano', '1 ano'],
    ['1ano', '1 ano'],
    ['1 ANO', '1 ano'],
    ['1Ano', '1 ano'],
  ])('normalizes "%s" → "1 ano"', (input, expected) => {
    expect(normalizePeriodicidade(input)).toBe(expected)
  })

  it.each([
    ['2 anos', '2 anos'],
    ['2anos', '2 anos'],
    ['2 Ano', '2 anos'],
    ['2 ANO', '2 anos'],
  ])('normalizes "%s" → "2 anos"', (input, expected) => {
    expect(normalizePeriodicidade(input)).toBe(expected)
  })

  it('returns the original string for unrecognized values', () => {
    expect(normalizePeriodicidade('3 meses')).toBe('3 meses')
    expect(normalizePeriodicidade('unknown')).toBe('unknown')
    expect(normalizePeriodicidade('')).toBe('')
  })
})

describe('parsePlanilha', () => {
  it('returns an error for empty data', () => {
    const { rows, errors } = parsePlanilha([])
    expect(rows).toHaveLength(0)
    expect(errors.length).toBeGreaterThan(0)
  })

  it('returns an error when there are no data rows (header only)', () => {
    const { errors } = parsePlanilha([['cliente', 'equipamento', 'periodicidade']])
    expect(errors.length).toBeGreaterThan(0)
    expect(errors[0].motivo).toMatch(/vazia/i)
  })

  it('returns an error when required columns are missing', () => {
    const { errors } = parsePlanilha([['foo', 'bar'], ['a', 'b']])
    expect(errors.length).toBeGreaterThan(0)
    expect(errors[0].motivo).toMatch(/colunas obrigatórias/i)
  })

  it('parses a minimal valid row', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade'],
      ['João Silva', 'Filtro X', '1 ano'],
    ]
    const { rows, errors } = parsePlanilha(data)
    expect(errors).toHaveLength(0)
    expect(rows).toHaveLength(1)
    expect(rows[0].cliente_nome).toBe('João Silva')
    expect(rows[0].equipamento).toBe('Filtro X')
    expect(rows[0].periodicidade).toBe('1 ano')
    expect(rows[0].celular).toBeNull()
    expect(rows[0].data_compra).toBeNull()
    expect(rows[0].ultima_troca_refil).toBeNull()
  })

  it('parses Excel serial dates in date columns', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade', 'ultima troca refil', 'data compra'],
      ['Ana', 'Filtro A', '6 meses', 44927, 44562],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows[0].ultima_troca_refil).toBeInstanceOf(Date)
    expect(rows[0].data_compra).toBeInstanceOf(Date)
    expect(rows[0].ultima_troca_refil!.getUTCFullYear()).toBe(2023)
  })

  it('parses the celular column', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade', 'celular'],
      ['Ana', 'Filtro A', '6 meses', '11999999999'],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows[0].celular).toBe('11999999999')
  })

  it('normalizes periodicidade during parsing', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade'],
      ['Ana', 'Filtro A', '6meses'],
      ['Maria', 'Filtro B', '1ANO'],
      ['Clara', 'Filtro C', '2 Anos'],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows[0].periodicidade).toBe('6 meses')
    expect(rows[1].periodicidade).toBe('1 ano')
    expect(rows[2].periodicidade).toBe('2 anos')
  })

  it('skips rows with no client name', () => {
    const data: unknown[][] = [
      ['cliente', 'equipamento', 'periodicidade'],
      ['João', 'Filtro X', '1 ano'],
      ['', 'Filtro Y', '6 meses'],
      [null, 'Filtro Z', '2 anos'],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows).toHaveLength(1)
  })

  it('skips empty rows', () => {
    const data: unknown[][] = [
      ['cliente', 'equipamento', 'periodicidade'],
      ['João', 'Filtro X', '1 ano'],
      [],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows).toHaveLength(1)
  })

  it('trims whitespace from client name', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade'],
      ['  João Silva  ', 'Filtro X', '1 ano'],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows[0].cliente_nome).toBe('João Silva')
  })

  it('detects periodicidade via "obsativo" column keyword', () => {
    const data = [
      ['nome', 'equipamento', 'obsativo'],
      ['Carlos', 'Filtro B', '6 meses'],
    ]
    const { rows, errors } = parsePlanilha(data)
    expect(errors).toHaveLength(0)
    expect(rows[0].periodicidade).toBe('6 meses')
  })

  it('handles multiple rows with some invalid dates', () => {
    const data = [
      ['cliente', 'equipamento', 'periodicidade', 'ultima troca refil'],
      ['João', 'Filtro X', '1 ano', 'invalid-date'],
      ['Ana', 'Filtro Y', '6 meses', 44927],
    ]
    const { rows } = parsePlanilha(data)
    expect(rows).toHaveLength(2)
    expect(rows[0].ultima_troca_refil).toBeNull()
    expect(rows[1].ultima_troca_refil).toBeInstanceOf(Date)
  })
})
