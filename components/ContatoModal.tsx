'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import {
  CalendarCheck,
  RefreshCw,
  PhoneCall,
  XCircle,
  PhoneMissed,
  AlertTriangle,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import type { ContatoStatus } from '@/lib/types'

const formSchema = z.object({
  status: z.enum(['Em Contato', 'Trocado', 'Sem Interesse', 'Inválido', 'Agendado']),
  data_contato: z.string().min(1, 'Data de contato é obrigatória'),
  proximo_retorno: z.string().optional(),
  observacao: z.string().optional(),
  valor_fechado: z.number().min(0, 'Valor não pode ser negativo').optional(),
})

type FormValues = z.infer<typeof formSchema>

interface ContatoModalProps {
  open: boolean
  onClose: () => void
  clienteId: string
  clienteNome: string
}

const statusOptions: Array<{
  value: ContatoStatus
  label: string
  icon: typeof CalendarCheck
  bg: string
  text: string
  ring: string
  selectedRing: string
  isNegative?: boolean
}> = [
  {
    value: 'Agendado',
    label: 'Agendado',
    icon: CalendarCheck,
    bg: 'bg-green-50',
    text: 'text-green-700',
    ring: 'ring-green-200',
    selectedRing: 'ring-green-500',
  },
  {
    value: 'Trocado',
    label: 'Trocado',
    icon: RefreshCw,
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    ring: 'ring-sky-200',
    selectedRing: 'ring-sky-500',
  },
  {
    value: 'Em Contato',
    label: 'Em Contato',
    icon: PhoneCall,
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-200',
    selectedRing: 'ring-amber-500',
  },
  {
    value: 'Sem Interesse',
    label: 'Sem Interesse',
    icon: XCircle,
    bg: 'bg-red-50',
    text: 'text-red-700',
    ring: 'ring-red-200',
    selectedRing: 'ring-red-500',
    isNegative: true,
  },
  {
    value: 'Inválido',
    label: 'Inválido',
    icon: PhoneMissed,
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    ring: 'ring-slate-200',
    selectedRing: 'ring-slate-500',
    isNegative: true,
  },
]

export default function ContatoModal({
  open,
  onClose,
  clienteId,
  clienteNome,
}: ContatoModalProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [formData, setFormData] = useState<Partial<FormValues>>({
    status: 'Em Contato',
    data_contato: new Date().toISOString().split('T')[0],
    proximo_retorno: '',
    observacao: '',
    valor_fechado: undefined,
  })
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmNegative, setConfirmNegative] = useState(false)

  useEffect(() => {
    if (open) {
      setFormData({
        status: 'Em Contato',
        data_contato: new Date().toISOString().split('T')[0],
        proximo_retorno: '',
        observacao: '',
        valor_fechado: undefined,
      })
      setErrors({})
      setConfirmNegative(false)
    }
  }, [open])

  const charCount = (formData.observacao ?? '').length
  const maxObs = 500
  const currentOption = statusOptions.find(s => s.value === formData.status)

  const submit = async () => {
    setErrors({})
    setIsSubmitting(true)

    try {
      const dataToValidate = {
        ...formData,
        proximo_retorno: formData.proximo_retorno || undefined,
        valor_fechado: formData.status === 'Trocado' ? formData.valor_fechado : undefined,
      }
      const validatedData = formSchema.parse(dataToValidate)

      const res = await fetch('/api/contatos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_cliente_equipamento: clienteId,
          ...validatedData,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error || 'Erro ao salvar contato.')
      }

      toast('Contato registrado com sucesso.', 'success')
      onClose()
      router.refresh()
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: Partial<Record<keyof FormValues, string>> = {}
        err.issues.forEach(e => {
          if (e.path[0]) fieldErrors[e.path[0] as keyof FormValues] = e.message
        })
        setErrors(fieldErrors)
      } else {
        toast(err instanceof Error ? err.message : 'Erro desconhecido.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (currentOption?.isNegative && !confirmNegative) {
      setConfirmNegative(true)
      return
    }
    await submit()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar contato"
      description={clienteNome}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-text">Resultado</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {statusOptions.map(opt => {
              const Icon = opt.icon
              const selected = formData.status === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({ ...prev, status: opt.value }))
                    setConfirmNegative(false)
                  }}
                  className={`flex flex-col items-center gap-1.5 rounded-lg p-3 text-xs font-medium ring-1 ring-inset transition-all ${opt.bg} ${opt.text} ${
                    selected ? `${opt.selectedRing} ring-2 shadow-sm` : `${opt.ring} hover:ring-2`
                  }`}
                  aria-pressed={selected}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  {opt.label}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="data_contato" className="block text-sm font-medium text-text">
              Data do contato
            </label>
            <input
              type="date"
              id="data_contato"
              value={formData.data_contato || ''}
              onChange={e => setFormData(prev => ({ ...prev, data_contato: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {errors.data_contato && (
              <p className="mt-1 text-xs text-danger">{errors.data_contato}</p>
            )}
          </div>

          <div>
            <label htmlFor="proximo_retorno" className="block text-sm font-medium text-text">
              Próximo retorno{' '}
              <span className="font-normal text-text-muted">(opcional)</span>
            </label>
            <input
              type="date"
              id="proximo_retorno"
              value={formData.proximo_retorno || ''}
              onChange={e => setFormData(prev => ({ ...prev, proximo_retorno: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {formData.status === 'Trocado' && (
            <div className="sm:col-span-2">
              <label htmlFor="valor_fechado" className="block text-sm font-medium text-text">
                Valor fechado (R$)
              </label>
              <input
                type="number"
                step="0.01"
                id="valor_fechado"
                value={formData.valor_fechado ?? ''}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    valor_fechado: e.target.value ? parseFloat(e.target.value) : undefined,
                  }))
                }
                className="mt-1 block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {errors.valor_fechado && (
                <p className="mt-1 text-xs text-danger">{errors.valor_fechado}</p>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="observacao" className="block text-sm font-medium text-text">
              Observação
            </label>
            <span className="text-xs text-text-muted">
              {charCount}/{maxObs}
            </span>
          </div>
          <textarea
            id="observacao"
            rows={3}
            maxLength={maxObs}
            value={formData.observacao || ''}
            onChange={e => setFormData(prev => ({ ...prev, observacao: e.target.value }))}
            className="mt-1 block w-full rounded-md border border-border bg-white p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Notas sobre o contato..."
          />
        </div>

        {confirmNegative && currentOption?.isNegative && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
            <div>
              <p className="font-medium text-amber-900">Confirmar resultado negativo?</p>
              <p className="mt-0.5 text-amber-800">
                Você está prestes a registrar &quot;{currentOption.label}&quot;. Clique em
                &quot;Confirmar registro&quot; para continuar.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {confirmNegative && currentOption?.isNegative ? 'Confirmar registro' : 'Salvar contato'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
