import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/auth'

export async function PATCH(req: NextRequest) {
  const session = await getSession()
  if (!session || session.users.phone !== process.env.ADMIN_PHONE) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  }

  const { user_id, pode_criar_post, role } = await req.json()
  if (!user_id) return NextResponse.json({ error: 'user_id obrigatório' }, { status: 400 })

  const ROLES = ['superadmin', 'curador', 'vendedor', 'responsavel_local', 'comum']
  if (role !== undefined && !ROLES.includes(role)) {
    return NextResponse.json({ error: 'role inválido' }, { status: 400 })
  }

  // UsuarioRow manda um campo por vez — só atualiza o que veio no corpo,
  // nunca sobrescreve o outro com um valor que não foi mexido.
  const patch: Record<string, boolean | string> = {}
  if (pode_criar_post !== undefined) patch.pode_criar_post = !!pode_criar_post
  if (role !== undefined) patch.role = role

  const sb = getSupabaseAdmin()
  const { error } = await sb.from('users').update(patch).eq('id', user_id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
