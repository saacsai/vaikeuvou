import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/auth'

export async function PATCH(req: NextRequest) {
  const session = await getSession()
  if (!session || session.users.phone !== process.env.ADMIN_PHONE) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  }

  const { user_id, pode_criar_post, pode_criar_local } = await req.json()
  if (!user_id) return NextResponse.json({ error: 'user_id obrigatório' }, { status: 400 })

  // UsuarioRow manda um toggle por vez — só atualiza o campo que veio no
  // corpo, nunca sobrescreve o outro com um valor que não foi mexido.
  const patch: Record<string, boolean> = {}
  if (pode_criar_post !== undefined) patch.pode_criar_post = !!pode_criar_post
  if (pode_criar_local !== undefined) patch.pode_criar_local = !!pode_criar_local

  const sb = getSupabaseAdmin()
  const { error } = await sb.from('users').update(patch).eq('id', user_id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
