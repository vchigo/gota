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

    const { data: vendedor, error: vendedorError } = await supabase
      .from('vendedor')
      .select('role')
      .eq('id_vendedor', user.id)
      .single()

    if (vendedorError || vendedor?.role !== 'gerente') {
      return NextResponse.json(
        { error: 'Acesso negado. Apenas gerentes podem importar planilhas.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { dados, arquivo_nome } = body as {
      dados?: unknown
      arquivo_nome?: string
    }

    if (!dados || !Array.isArray(dados)) {
      return NextResponse.json({ error: 'Dados inválidos fornecidos.' }, { status: 400 })
    }

    let adicionados = 0
    let atualizados = 0
    const problematicos: Array<{ cliente_nome: string; equipamento: string; motivo: string }> = []
    const validPeriodicidades = ['6 meses', '1 ano', '2 anos']

    const validRows: Array<{
      cliente_nome: string
      equipamento: string
      periodicidade: string
      data_compra: string | null
      ultima_troca_refil: string | null
    }> = []

    for (const row of dados) {
      if (!validPeriodicidades.includes(row.periodicidade)) {
        problematicos.push({
          cliente_nome: row.cliente_nome,
          equipamento: row.equipamento,
          motivo: `Periodicidade inválida: ${row.periodicidade}`,
        })
        continue
      }
      if (!row.cliente_nome || !row.equipamento) {
        problematicos.push({
          cliente_nome: row.cliente_nome || 'Desconhecido',
          equipamento: row.equipamento || 'Desconhecido',
          motivo: 'Faltam dados obrigatórios.',
        })
        continue
      }

      validRows.push({
        cliente_nome: row.cliente_nome,
        equipamento: row.equipamento,
        periodicidade: row.periodicidade,
        data_compra: row.data_compra || null,
        ultima_troca_refil: row.ultima_troca_refil || null,
      })
    }

    if (validRows.length > 0) {
      const { data: existingData } = await supabase
        .from('cliente_equipamento')
        .select('cliente_nome, equipamento')

      const existingSet = new Set(
        (existingData || []).map(r => `${r.cliente_nome}::${r.equipamento}`)
      )

      for (const row of validRows) {
        if (existingSet.has(`${row.cliente_nome}::${row.equipamento}`)) {
          atualizados++
        } else {
          adicionados++
        }
      }

      const { error: upsertError } = await supabase
        .from('cliente_equipamento')
        .upsert(validRows, {
          onConflict: 'cliente_nome, equipamento',
          ignoreDuplicates: false,
        })

      if (upsertError) {
        console.error('Upsert Error:', upsertError)
        return NextResponse.json(
          { error: 'Falha ao gravar no banco de dados.' },
          { status: 500 }
        )
      }
    }

    const { error: historicoError } = await supabase
      .from('historico_importacao')
      .insert({
        id_vendedor: user.id,
        arquivo_nome: arquivo_nome ?? null,
        total_linhas: dados.length,
        adicionados,
        atualizados,
        problematicos: problematicos.length,
      })

    if (historicoError) {
      console.error('Histórico import error:', historicoError)
    }

    return NextResponse.json({
      adicionados,
      atualizados,
      problematicos,
    })
  } catch (error: unknown) {
    console.error('Import Error:', error)
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 })
  }
}
