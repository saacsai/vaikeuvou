import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession, canManageLocal } from '@/lib/auth'
import { validarPromocao, hojeSP } from '@/lib/promocao'

type Props = { params: Promise<{ id: string }> }

// Promoção do Local: uma ativa por vez (índice único parcial no banco).
// POST cria uma nova e encerra a anterior; PATCH corrige a ativa; DELETE
// encerra a ativa. Encerrada nunca é apagada — os vouchers do passo 4 vão
// apontar pra ela.

async function autorizar(id: string) {
  const session = await getSession()
  if (!session) return { erro: NextResponse.json({ error: 'Não autenticado.' }, { status: 401 }) }

  const sb = getSupabaseAdmin()
  const { data: local } = await sb.from('locals').select('id, dono_user_id, curador_user_id').eq('id', id).maybeSingle()
  if (!local) return { erro: NextResponse.json({ error: 'Local não encontrado.' }, { status: 404 }) }
  if (!canManageLocal(session.users, local)) {
    return { erro: NextResponse.json({ error: 'Você não gerencia esse Local.' }, { status: 403 }) }
  }
  return { sb, local, session }
}

async function validarCorpo(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const v = validarPromocao(body)
  if (!v.ok) return { erro: NextResponse.json({ error: v.erro }, { status: 400 }) }
  if (v.dados.fim < hojeSP()) return { erro: NextResponse.json({ error: 'A vigência já terminou — escolha um fim a partir de hoje.' }, { status: 400 }) }
  return { dados: v.dados }
}

export async function POST(req: NextRequest, { params }: Props) {
  const { id } = await params
  const a = await autorizar(id)
  if ('erro' in a) return a.erro
  const c = await validarCorpo(req)
  if ('erro' in c) return c.erro

  const { error: errEnc } = await a.sb
    .from('promocoes_local')
    .update({ ativa: false, encerrada_em: new Date().toISOString() })
    .eq('local_id', a.local.id).eq('ativa', true)
  if (errEnc) return NextResponse.json({ error: errEnc.message }, { status: 500 })

  const { data, error } = await a.sb
    .from('promocoes_local')
    .insert({ ...c.dados, local_id: a.local.id, criado_por: a.session.user_id })
    .select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true, promocao: data })
}

export async function PATCH(req: NextRequest, { params }: Props) {
  const { id } = await params
  const a = await autorizar(id)
  if ('erro' in a) return a.erro
  const c = await validarCorpo(req)
  if ('erro' in c) return c.erro

  const { data, error } = await a.sb
    .from('promocoes_local')
    .update(c.dados)
    .eq('local_id', a.local.id).eq('ativa', true)
    .select('*').maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Nenhuma promoção ativa pra editar.' }, { status: 404 })

  return NextResponse.json({ ok: true, promocao: data })
}

export async function DELETE(_req: NextRequest, { params }: Props) {
  const { id } = await params
  const a = await autorizar(id)
  if ('erro' in a) return a.erro

  const { data, error } = await a.sb
    .from('promocoes_local')
    .update({ ativa: false, encerrada_em: new Date().toISOString() })
    .eq('local_id', a.local.id).eq('ativa', true)
    .select('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Nenhuma promoção ativa.' }, { status: 404 })

  return NextResponse.json({ ok: true })
}
