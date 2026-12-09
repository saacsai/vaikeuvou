import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSession } from '@/lib/auth'

// Foto de capa do Local — mesmo fluxo da imagem de cabeçalho do evento
// (app/api/eventos/imagem-cabecalho): o recorte é feito no navegador e só
// sobe depois que o Local já existe. Reaproveita o bucket event-headers,
// numa pasta própria, pra não exigir bucket novo no Supabase.
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const form    = await req.formData()
  const localId = form.get('local_id') as string | null
  const file    = form.get('imagem') as File | null
  if (!localId || !file) return NextResponse.json({ error: 'Dados incompletos.' }, { status: 400 })

  const sb = getSupabaseAdmin()
  const { data: local } = await sb
    .from('locals')
    .select('id, dono_user_id')
    .eq('id', localId)
    .single()

  if (!local) return NextResponse.json({ error: 'Local não encontrado.' }, { status: 404 })
  if (local.dono_user_id !== session.user_id) {
    return NextResponse.json({ error: 'Esse Local não é seu.' }, { status: 403 })
  }

  const path  = `locals/${local.id}/capa-${Date.now()}.jpg`
  const bytes = await file.arrayBuffer()

  const { error: upErr } = await sb.storage
    .from('event-headers')
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true })

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })

  const { data: { publicUrl } } = sb.storage.from('event-headers').getPublicUrl(path)

  await sb.from('locals').update({ foto_url: publicUrl }).eq('id', local.id)

  return NextResponse.json({ ok: true, url: publicUrl })
}
