import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/auth'
import { diaValido } from '@/lib/grupo'

// Anfitrião cria o grupo escolhendo o dia. Já entra como 1º membro. Se ele
// já tem grupo (não cancelado) nesse Local nesse dia, devolve o existente em
// vez de duplicar — um por anfitrião/Local/dia.
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Entre na sua conta pra montar um grupo.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const localId = typeof body.local_id === 'string' ? body.local_id : ''
  const dia = typeof body.dia === 'string' ? body.dia : ''

  const sb = getSupabaseAdmin()
  const { data: local } = await sb.from('locals').select('id, ativo').eq('id', localId).maybeSingle()
  if (!local?.ativo) return NextResponse.json({ error: 'Local não encontrado.' }, { status: 404 })

  const { data: promo } = await sb.from('promocoes_local').select('*').eq('local_id', local.id).eq('ativa', true).maybeSingle()
  if (!promo) return NextResponse.json({ error: 'Esse local não tem promoção ativa agora.' }, { status: 400 })
  if (!diaValido(promo, dia)) return NextResponse.json({ error: 'Esse dia não vale pra promoção — escolha outro.' }, { status: 400 })

  const { data: existente } = await sb
    .from('grupos_voucher').select('id')
    .eq('anfitriao_user_id', session.user_id).eq('local_id', local.id).eq('dia', dia).neq('status', 'cancelado')
    .maybeSingle()
  if (existente) return NextResponse.json({ ok: true, id: existente.id, existente: true })

  const { data: grupo, error } = await sb
    .from('grupos_voucher')
    .insert({ local_id: local.id, promocao_id: promo.id, anfitriao_user_id: session.user_id, dia })
    .select('id').single()
  if (error || !grupo) return NextResponse.json({ error: error?.message ?? 'Erro ao criar o grupo.' }, { status: 500 })

  const { error: errMembro } = await sb.from('grupo_voucher_membros').insert({ grupo_id: grupo.id, user_id: session.user_id })
  if (errMembro) {
    await sb.from('grupos_voucher').delete().eq('id', grupo.id)
    return NextResponse.json({ error: errMembro.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, id: grupo.id })
}
