import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/auth'

type Props = { params: Promise<{ id: string }> }

const MSG: Record<string, { status: number; error?: string }> = {
  entrou:         { status: 200 },
  completou:      { status: 200 },
  ja_membro:      { status: 200 },
  saiu:           { status: 200 },
  nao_encontrado: { status: 404, error: 'Grupo não encontrado.' },
  cancelado:      { status: 409, error: 'Esse grupo foi cancelado por quem convidou.' },
  cheio:          { status: 409, error: 'Esse grupo já fechou — não cabe mais ninguém.' },
  expirado:       { status: 409, error: 'O dia desse grupo já passou.' },
  anfitriao:      { status: 400, error: 'Quem convida não sai do grupo — cancele o convite.' },
  travado:        { status: 409, error: 'O grupo já fechou — não dá mais pra sair.' },
  nao_membro:     { status: 400, error: 'Você não está nesse grupo.' },
}

// entrar (precisa do token do link), sair (amigo, só aberto), cancelar
// (anfitrião, só aberto). Entrar/sair passam por funções com lock no banco
// pra trava no tamanho do grupo valer mesmo com confirmações simultâneas.
export async function POST(req: NextRequest, { params }: Props) {
  const { id } = await params
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Entre na sua conta.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const sb = getSupabaseAdmin()
  const { data: grupo } = await sb.from('grupos_voucher').select('id, token_convite, anfitriao_user_id, status').eq('id', id).maybeSingle()
  if (!grupo) return NextResponse.json({ error: 'Grupo não encontrado.' }, { status: 404 })

  if (body.acao === 'entrar' || body.acao === 'sair') {
    if (body.acao === 'entrar' && body.token !== grupo.token_convite) {
      return NextResponse.json({ error: 'Link de convite inválido.' }, { status: 403 })
    }
    const fn = body.acao === 'entrar' ? 'entrar_grupo_voucher' : 'sair_grupo_voucher'
    const { data: res, error } = await sb.rpc(fn, { p_grupo: grupo.id, p_user: session.user_id })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const m = MSG[res as string] ?? { status: 500, error: 'Erro inesperado.' }
    return m.error ? NextResponse.json({ error: m.error, resultado: res }, { status: m.status }) : NextResponse.json({ ok: true, resultado: res })
  }

  if (body.acao === 'cancelar') {
    if (grupo.anfitriao_user_id !== session.user_id) return NextResponse.json({ error: 'Só quem convidou pode cancelar.' }, { status: 403 })
    if (grupo.status !== 'aberto') return NextResponse.json({ error: 'O grupo já fechou — não dá mais pra cancelar.' }, { status: 409 })
    const { data, error } = await sb
      .from('grupos_voucher')
      .update({ status: 'cancelado', cancelado_em: new Date().toISOString() })
      .eq('id', grupo.id).eq('status', 'aberto')
      .select('id')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data?.length) return NextResponse.json({ error: 'O grupo já fechou — não dá mais pra cancelar.' }, { status: 409 })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 })
}
