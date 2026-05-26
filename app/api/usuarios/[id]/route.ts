import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const updateSchema = z.object({
  nome: z.string().min(1).max(120).optional(),
  role: z.enum(['vendedor', 'gerente']).optional(),
  ativo: z.boolean().optional(),
})

const deleteSchema = z.object({
  modo: z.enum(['redirecionar', 'liberar']),
  id_destino: z.string().uuid().optional(),
})

async function assertGerente(userId: string) {
  const supabase = createClient()
  const { data: vendedor } = await supabase
    .from('vendedor')
    .select('role')
    .eq('id_vendedor', userId)
    .single()
  return vendedor?.role === 'gerente'
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    if (!(await assertGerente(user.id))) {
      return NextResponse.json({ error: 'Apenas gerentes.' }, { status: 403 })
    }

    const body = await request.json()
    const parsed = updateSchema.parse(body)
    const updates: Record<string, unknown> = {}
    if (parsed.nome !== undefined) updates.nome = parsed.nome.trim()
    if (parsed.role !== undefined) updates.role = parsed.role
    if (parsed.ativo !== undefined) updates.ativo = parsed.ativo

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nada a atualizar.' }, { status: 400 })
    }

    let admin
    try {
      admin = createAdminClient()
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : 'Erro de configuração.' },
        { status: 500 }
      )
    }

    const { error: updateError } = await admin
      .from('vendedor')
      .update(updates)
      .eq('id_vendedor', params.id)

    if (updateError) {
      console.error('Update vendedor error:', updateError)
      return NextResponse.json({ error: 'Falha ao atualizar.' }, { status: 500 })
    }

    if (parsed.ativo === true) {
      await admin.auth.admin.updateUserById(params.id, { ban_duration: 'none' })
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    if (!(await assertGerente(user.id))) {
      return NextResponse.json({ error: 'Apenas gerentes.' }, { status: 403 })
    }

    if (params.id === user.id) {
      return NextResponse.json(
        { error: 'Você não pode desativar a si mesmo.' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { modo, id_destino } = deleteSchema.parse(body)

    if (modo === 'redirecionar' && !id_destino) {
      return NextResponse.json(
        { error: 'É necessário informar o vendedor de destino.' },
        { status: 400 }
      )
    }

    let admin
    try {
      admin = createAdminClient()
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : 'Erro de configuração.' },
        { status: 500 }
      )
    }

    if (modo === 'redirecionar' && id_destino) {
      const { error: destinoErr } = await admin
        .from('vendedor')
        .select('id_vendedor')
        .eq('id_vendedor', id_destino)
        .eq('ativo', true)
        .single()

      if (destinoErr) {
        return NextResponse.json(
          { error: 'Vendedor de destino não encontrado ou inativo.' },
          { status: 400 }
        )
      }

      const { error: updateErr } = await admin
        .from('contato')
        .update({ id_vendedor: id_destino })
        .eq('id_vendedor', params.id)

      if (updateErr) {
        console.error('Redirect contatos error:', updateErr)
        return NextResponse.json(
          { error: 'Falha ao redirecionar contatos.' },
          { status: 500 }
        )
      }
    } else if (modo === 'liberar') {
      const { error: deleteErr } = await admin
        .from('contato')
        .delete()
        .eq('id_vendedor', params.id)

      if (deleteErr) {
        console.error('Delete contatos error:', deleteErr)
        return NextResponse.json(
          { error: 'Falha ao liberar contatos.' },
          { status: 500 }
        )
      }
    }

    const { error: inactErr } = await admin
      .from('vendedor')
      .update({ ativo: false })
      .eq('id_vendedor', params.id)

    if (inactErr) {
      console.error('Inativar vendedor error:', inactErr)
      return NextResponse.json(
        { error: 'Falha ao inativar vendedor.' },
        { status: 500 }
      )
    }

    const { error: banErr } = await admin.auth.admin.updateUserById(params.id, {
      ban_duration: '876000h',
    })

    if (banErr) {
      console.error('Ban user error:', banErr)
      return NextResponse.json(
        {
          error:
            'Vendedor inativado, mas falhou ao bloquear login: ' + banErr.message,
        },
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
