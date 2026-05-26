import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const perfilSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatório').max(120),
})

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    }

    const body = await request.json()
    const { nome } = perfilSchema.parse(body)
    const nomeNormalizado = nome.trim()

    const { error: updateError } = await supabase
      .from('vendedor')
      .update({ nome: nomeNormalizado })
      .eq('id_vendedor', user.id)

    if (updateError) {
      console.error('Update perfil error:', updateError)
      return NextResponse.json({ error: 'Falha ao atualizar perfil.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, nome: nomeNormalizado })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Erro de validação', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Server error:', error)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
