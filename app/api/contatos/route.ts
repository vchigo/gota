import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { z } from 'zod'

const contatoSchema = z.object({
  id_cliente_equipamento: z.string().uuid(),
  status: z.enum(['Em Contato', 'Trocado', 'Sem Interesse', 'Inválido', 'Agendado']),
  data_contato: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: 'Data de contato inválida',
  }),
  proximo_retorno: z
    .string()
    .optional()
    .nullable()
    .refine(val => !val || !isNaN(Date.parse(val)), {
      message: 'Próximo retorno inválido',
    }),
  observacao: z.string().optional().nullable(),
  valor_fechado: z.number().optional().nullable(),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = contatoSchema.parse(body)

    const { error: insertError } = await supabase.from('contato').insert({
      id_cliente_equipamento: validatedData.id_cliente_equipamento,
      id_vendedor: user.id,
      status: validatedData.status,
      data_contato: validatedData.data_contato,
      proximo_retorno: validatedData.proximo_retorno,
      observacao: validatedData.observacao,
      valor_fechado:
        validatedData.status === 'Trocado' ? validatedData.valor_fechado : null,
    })

    if (insertError) {
      console.error('Insert error:', insertError)
      return NextResponse.json(
        { error: 'Falha ao registrar contato.' },
        { status: 500 }
      )
    }

    // Status "Trocado" atualiza ultima_troca_refil do cliente. Como a
    // policy de UPDATE em cliente_equipamento é só para gerente, usamos
    // o admin client aqui (depois de validar o usuário). data_vencimento
    // é coluna gerada e recalcula automaticamente.
    if (validatedData.status === 'Trocado') {
      try {
        const admin = createAdminClient()
        const { error: updateError } = await admin
          .from('cliente_equipamento')
          .update({
            ultima_troca_refil: validatedData.data_contato,
            updated_at: new Date().toISOString(),
          })
          .eq('id_cliente_equipamento', validatedData.id_cliente_equipamento)
        if (updateError) {
          console.error('Erro ao atualizar última troca:', updateError)
        }
      } catch (adminErr) {
        console.error('Admin client erro:', adminErr)
      }
    }

    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Erro de validação', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Server error:', error)
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 })
  }
}
