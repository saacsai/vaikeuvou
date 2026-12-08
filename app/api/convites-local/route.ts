import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession, canInviteLocal } from '@/lib/auth'

// Gera o link que o curador/vendedor manda pessoalmente (WhatsApp, no mesmo
// canal da conversa que ele já está tendo com o dono) — a ferramenta não
// dispara nada sozinha. Ver vaikeuvou_pivot_b2b2c_curadoria.md.
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || !canInviteLocal(session.users)) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  }

  const { nome_sugerido, cidade_sugerida, tipo } = await req.json().catch(() => ({}))

  if (tipo !== undefined && tipo !== 'comercial' && tipo !== 'atracao') {
    return NextResponse.json({ error: 'tipo inválido' }, { status: 400 })
  }

  const sb = getSupabaseAdmin()
  const { data, error } = await sb
    .from('convites_local')
    .insert({
      criado_por_user_id: session.user_id,
      nome_sugerido: nome_sugerido || null,
      cidade_sugerida: cidade_sugerida || null,
      tipo: tipo || 'comercial',
    })
    .select('token')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Erro ao gerar convite' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, token: data.token })
}
