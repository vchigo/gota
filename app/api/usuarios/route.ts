import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const createSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
  nome: z.string().min(1, 'Nome obrigatório').max(120),
  role: z.enum(['vendedor', 'gerente']),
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

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    }

    if (!(await assertGerente(user.id))) {
      return NextResponse.json(
        { error: 'Apenas gerentes podem criar usuários.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { email, password, nome, role } = createSchema.parse(body)
    const nomeNormalizado = nome.trim()

    let admin
    try {
      admin = createAdminClient()
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : 'Service role key não configurada.',
        },
        { status: 500 }
      )
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome: nomeNormalizado, role },
    })

    if (createErr || !created.user) {
      console.error('Create user error:', createErr)
      return NextResponse.json(
        { error: createErr?.message || 'Falha ao criar usuário no Auth.' },
        { status: 500 }
      )
    }

    const { error: upsertErr } = await admin
      .from('vendedor')
      .upsert({
        id_vendedor: created.user.id,
        nome: nomeNormalizado,
        role,
        ativo: true,
      })

    if (upsertErr) {
      console.error('Upsert vendedor error:', upsertErr)
      return NextResponse.json(
        { error: 'Usuário criado, mas falhou ao gravar perfil.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, id: created.user.id })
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
