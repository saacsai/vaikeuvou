import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { generateSlug } from '@/lib/slug'
import { getSession, canCreateLocal } from '@/lib/auth'
import { composeLocalBrief } from '@/lib/blogBrief'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  // Mesma trava de app/criar-local/page.tsx — nunca confiar só na validação
  // do cliente (a UI já bloqueia, mas a rota precisa bloquear de novo).
  if (!canCreateLocal(session.users)) {
    return NextResponse.json({ error: 'Cadastro de Local disponível só por indicação.' }, { status: 403 })
  }

  const { nome, cidade, categoria, descricao, endereco, contato, horario, link } = await req.json()

  if (!nome?.trim() || !cidade?.trim()) {
    return NextResponse.json({ error: 'Nome e cidade são obrigatórios.' }, { status: 400 })
  }

  const sb = getSupabaseAdmin()

  let slug = generateSlug(nome)
  let tentativas = 0
  while (tentativas < 3) {
    const { data: existente } = await sb.from('locals').select('id').eq('slug', slug).single()
    if (!existente) break
    slug = generateSlug(nome)
    tentativas++
  }

  const { data, error } = await sb
    .from('locals')
    .insert({
      slug,
      nome: nome.trim(),
      cidade: cidade.trim(),
      categoria: categoria || null,
      descricao: descricao || null,
      endereco: endereco || null,
      contato: contato || null,
      horario: horario || null,
      link: link || null,
      dono_user_id: session.user_id,
    })
    .select('id, slug, edit_token')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Erro ao cadastrar Local' }, { status: 500 })
  }

  // Entra na mesma fila editorial que #VamoAí/#Tendeu/etc já usam — vira post
  // de verdade no WordPress por processamento manual (ver app/admin/pautas).
  await sb.from('blog_briefs').insert({
    tipo: 'Local',
    titulo: nome.trim(),
    ideias_centrais: composeLocalBrief({ nome, cidade, categoria, descricao, endereco, contato, horario, link }),
    status: 'pendente',
  })

  return NextResponse.json({ ok: true, slug: data.slug, edit_token: data.edit_token })
}
