import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const removeSchema = z.object({
  id_cliente_equipamento: z.string().uuid(),
})

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    }

    const { data: vendedor } = await supabase
      .from('vendedor')
      .select('role')
      .eq('id_vendedor', user.id)
      .single()

    if (vendedor?.role !== 'gerente') {
      return NextResponse.json(
        { error: 'Apenas gerentes podem remover proteção.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { id_cliente_equipamento } = removeSchema.parse(body)

    const { error: deleteError } = await supabase
      .from('contato')
      .delete()
      .eq('id_cliente_equipamento', id_cliente_equipamento)

    if (deleteError) {
      console.error('Delete error:', deleteError)
      return NextResponse.json(
        { error: 'Falha ao remover proteção.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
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
