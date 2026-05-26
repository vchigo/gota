import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = createClient()

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    }

    const { data: vendedor } = await supabase
      .from('vendedor')
      .select('role')
      .eq('id_vendedor', user.id)
      .single()

    if (vendedor?.role !== 'gerente') {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const body = await request.json()
    const { chaves } = body as { chaves: Array<{ cliente_nome: string; equipamento: string }> }

    if (!Array.isArray(chaves)) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
    }

    const { data: existing } = await supabase
      .from('cliente_equipamento')
      .select('cliente_nome, equipamento, periodicidade, ultima_troca_refil, data_compra')

    const existingMap = new Map<
      string,
      { periodicidade: string; ultima_troca_refil: string | null; data_compra: string | null }
    >()

    for (const e of existing ?? []) {
      existingMap.set(`${e.cliente_nome}::${e.equipamento}`, {
        periodicidade: e.periodicidade,
        ultima_troca_refil: e.ultima_troca_refil,
        data_compra: e.data_compra,
      })
    }

    const resultado = chaves.map(k => {
      const found = existingMap.get(`${k.cliente_nome}::${k.equipamento}`)
      return { ...k, status: found ? 'atualizacao' : 'novo' }
    })

    return NextResponse.json({ resultado })
  } catch (error) {
    console.error('Preview error:', error)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
