'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import * as xlsx from 'xlsx'
import { motion } from 'framer-motion'
import {
  Upload,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { parsePlanilha, type PlanilhaRow } from '@/lib/parsers/planilhaImportacao'

type PreviewStatus = 'novo' | 'atualizacao'

type PreviewRow = PlanilhaRow & {
  previewStatus: PreviewStatus
}

type Report = {
  adicionados: number
  atualizados: number
  problematicos: { cliente_nome: string; equipamento: string; motivo: string }[]
}

const statusStyles: Record<
  PreviewStatus,
  { row: string; badge: string; label: string }
> = {
  novo: {
    row: 'bg-sky-50/60',
    badge: 'bg-sky-100 text-sky-800 ring-sky-200',
    label: 'Novo',
  },
  atualizacao: {
    row: 'bg-amber-50/60',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
    label: 'Atualização',
  },
}

function formatDate(value: Date | null) {
  if (!value) return '-'
  return value.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

export default function ImportadorPlanilha() {
  const { toast } = useToast()
  const router = useRouter()
  const [preview, setPreview] = useState<PreviewRow[]>([])
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [progress, setProgress] = useState(0)
  const [report, setReport] = useState<Report | null>(null)
  const [arquivoNome, setArquivoNome] = useState<string | null>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setReport(null)
    setPreview([])
    setArquivoNome(file.name)
    setLoadingPreview(true)

    try {
      const buffer = await file.arrayBuffer()
      const wb = xlsx.read(buffer, { type: 'array' })
      const wsname = wb.SheetNames[0]
      const ws = wb.Sheets[wsname]
      const rawData = xlsx.utils.sheet_to_json(ws, { header: 1 }) as unknown[][]
      const { rows, errors } = parsePlanilha(rawData)
      if (errors.length > 0) throw new Error(errors[0].motivo)

      const previewRes = await fetch('/api/importar/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chaves: rows.map(r => ({
            cliente_nome: r.cliente_nome,
            equipamento: r.equipamento,
          })),
        }),
      })

      if (!previewRes.ok) throw new Error('Falha ao gerar preview.')

      const previewData = await previewRes.json()
      const statusMap = new Map<string, PreviewStatus>()
      for (const r of previewData.resultado as Array<{
        cliente_nome: string
        equipamento: string
        status: PreviewStatus
      }>) {
        statusMap.set(`${r.cliente_nome}::${r.equipamento}`, r.status)
      }

      setPreview(
        rows.map(r => ({
          ...r,
          previewStatus:
            statusMap.get(`${r.cliente_nome}::${r.equipamento}`) ?? 'novo',
        }))
      )
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro ao processar.', 'error')
    } finally {
      setLoadingPreview(false)
      e.target.value = ''
    }
  }

  const handleConfirmar = async () => {
    setConfirming(true)
    setProgress(10)

    const tick = setInterval(() => {
      setProgress(p => (p < 90 ? p + 8 : p))
    }, 250)

    try {
      const response = await fetch('/api/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dados: preview, arquivo_nome: arquivoNome }),
      })

      clearInterval(tick)
      setProgress(100)

      if (!response.ok) throw new Error('Falha ao importar dados.')

      const result: Report = await response.json()
      setReport(result)
      setPreview([])
      setArquivoNome(null)
      toast(
        `${result.adicionados} novos · ${result.atualizados} atualizados`,
        'success'
      )
      router.refresh()
    } catch (err) {
      clearInterval(tick)
      toast(err instanceof Error ? err.message : 'Erro ao enviar dados.', 'error')
    } finally {
      setConfirming(false)
      setTimeout(() => setProgress(0), 800)
    }
  }

  const novos = preview.filter(r => r.previewStatus === 'novo').length
  const atualizacoes = preview.filter(r => r.previewStatus === 'atualizacao').length

  return (
    <div className="space-y-6">
      <label
        htmlFor="planilha"
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-slate-50/60 px-4 py-10 text-center transition-colors hover:border-primary hover:bg-sky-50/60"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
          <Upload className="h-6 w-6" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-medium text-text">
            Selecione a planilha (.xlsx) da gerente
          </p>
          <p className="text-xs text-text-muted">
            Os dados serão exibidos para revisão antes do envio
          </p>
        </div>
        <input
          id="planilha"
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileUpload}
          disabled={loadingPreview || confirming}
          className="sr-only"
        />
      </label>

      {report && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm"
        >
          <div className="flex items-center gap-2 font-semibold text-green-900">
            <CheckCircle2 className="h-5 w-5" />
            Importação concluída
          </div>
          <ul className="mt-2 space-y-1 text-green-800">
            <li>
              Adicionados: <strong>{report.adicionados}</strong>
            </li>
            <li>
              Atualizados: <strong>{report.atualizados}</strong>
            </li>
          </ul>
          {report.problematicos.length > 0 && (
            <div className="mt-3 border-t border-green-200 pt-3">
              <p className="font-medium text-red-800">
                Linhas problemáticas ({report.problematicos.length}):
              </p>
              <ul className="mt-1 max-h-40 list-inside list-disc space-y-0.5 overflow-y-auto text-xs text-red-700">
                {report.problematicos.map((p, i) => (
                  <li key={i}>
                    {p.cliente_nome} — {p.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}

      {preview.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <FileSpreadsheet className="h-4 w-4" />
                {preview.length} linhas
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-200">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                {novos} novos
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                <RefreshCw className="h-3 w-3" />
                {atualizacoes} atualizações
              </span>
            </div>
            <Button
              onClick={handleConfirmar}
              loading={confirming}
              disabled={loadingPreview}
            >
              Confirmar importação
            </Button>
          </div>

          {progress > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <motion.div
                animate={{ width: `${progress}%` }}
                className="h-full bg-primary"
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-border shadow-card">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Status
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Cliente
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Equipamento
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Periodicidade
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Última troca
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Data compra
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {preview.slice(0, 200).map((row, idx) => {
                  const sty = statusStyles[row.previewStatus]
                  return (
                    <tr key={idx} className={sty.row}>
                      <td className="px-4 py-2 text-xs">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${sty.badge}`}
                        >
                          {sty.label}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm font-medium text-text">
                        {row.cliente_nome}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-muted">{row.equipamento}</td>
                      <td className="px-4 py-2 text-sm text-text-muted">
                        {row.periodicidade}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-muted">
                        {formatDate(row.ultima_troca_refil)}
                      </td>
                      <td className="px-4 py-2 text-sm text-text-muted">
                        {formatDate(row.data_compra)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {preview.length > 200 && (
              <div className="border-t border-border bg-slate-50 px-4 py-2 text-center text-xs text-text-muted">
                Mostrando 200 de {preview.length} linhas.
              </div>
            )}
          </div>
        </div>
      )}

      {loadingPreview && !preview.length && (
        <div className="flex items-center gap-2 rounded-md bg-sky-50 p-3 text-sm text-sky-800">
          <AlertTriangle className="h-4 w-4" />
          Processando planilha...
        </div>
      )}
    </div>
  )
}
