import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession, canManageLocal } from '@/lib/auth'
import { parseVideoLocal } from '@/lib/video'

type Props = { params: Promise<{ id: string }> }

// Só os campos que o dono/curador pode mexer pelo painel. Cidade, slug, tipo,
// dono e curador ficam de fora de propósito — mudar cidade troca o Local de
// subdomínio e quebra links já compartilhados.
const EDITAVEIS = ['nome', 'categoria', 'descricao', 'endereco', 'contato', 'horario', 'link', 'video_url'] as const

export async function PATCH(req: NextRequest, { params }: Props) {
  const { id } = await params
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const sb = getSupabaseAdmin()
  const { data: local } = await sb
    .from('locals')
    .select('id, dono_user_id, curador_user_id')
    .eq('id', id)
    .single()

  if (!local) return NextResponse.json({ error: 'Local não encontrado.' }, { status: 404 })
  if (!canManageLocal(session.users, local)) {
    return NextResponse.json({ error: 'Você não gerencia esse Local.' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const patch: Record<string, string | null> = {}
  for (const k of EDITAVEIS) {
    if (k in body) patch[k] = typeof body[k] === 'string' && body[k].trim() ? body[k].trim() : null
  }

  if ('nome' in patch && !patch.nome) return NextResponse.json({ error: 'Nome é obrigatório.' }, { status: 400 })
  if (patch.video_url && !parseVideoLocal(patch.video_url)) {
    return NextResponse.json({ error: 'Link de vídeo não reconhecido — use YouTube ou Instagram.' }, { status: 400 })
  }

  const { error } = await sb.from('locals').update(patch).eq('id', local.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
