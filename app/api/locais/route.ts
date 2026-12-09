import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { generateSlug } from '@/lib/slug'
import { getSession } from '@/lib/auth'

// Local nunca nasce por autosserviço — só completando um convite (ver
// app/convite/[token]). O convite já existe antes do Local (criado por quem
// pode convidar, ver /api/convites-local); aqui só fechamos o cadastro.
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { token, nome, cidade, categoria, descricao, endereco, contato, horario, link, foto_url, video_url } = await req.json()

  if (!token) return NextResponse.json({ error: 'Convite inválido.' }, { status: 400 })
  if (!nome?.trim()) {
    return NextResponse.json({ error: 'Nome é obrigatório.' }, { status: 400 })
  }

  const sb = getSupabaseAdmin()

  const { data: convite } = await sb
    .from('convites_local')
    .select('id, criado_por_user_id, usado_em, tipo, cidade_sugerida')
    .eq('token', token)
    .maybeSingle()

  if (!convite) return NextResponse.json({ error: 'Convite não encontrado.' }, { status: 404 })
  if (convite.usado_em) return NextResponse.json({ error: 'Esse convite já foi usado.' }, { status: 409 })

  // Cidade travada pelo convite quando quem convidou já definiu — o dono não
  // pode mudar o Local de subdomínio por conta própria.
  const cidadeFinal = (convite.cidade_sugerida ?? cidade ?? '').trim()
  if (!cidadeFinal) return NextResponse.json({ error: 'Cidade é obrigatória.' }, { status: 400 })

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
      cidade: cidadeFinal,
      categoria: categoria || null,
      descricao: descricao || null,
      endereco: endereco || null,
      contato: contato || null,
      horario: horario || null,
      link: link || null,
      foto_url: foto_url || null,
      video_url: video_url || null,
      dono_user_id: session.user_id,
      // Responsável direto = quem mandou o convite (vendedor ou curador).
      curador_user_id: convite.criado_por_user_id,
      // Derivado do convite, nunca do que o cliente manda — tipo decide a
      // cobrança (comercial) ou não (atração/guia).
      tipo: convite.tipo,
      ativo: true,
    })
    .select('id, slug')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Erro ao cadastrar Local' }, { status: 500 })
  }

  await sb
    .from('convites_local')
    .update({ usado_em: new Date().toISOString(), local_id: data.id })
    .eq('id', convite.id)

  // Completar o convite é o que promove a pessoa a responsavel_local — só
  // sobe de papel se ainda for 'comum' (não rebaixa alguém que já é
  // curador/vendedor/superadmin por engano).
  await sb
    .from('users')
    .update({ role: 'responsavel_local' })
    .eq('id', session.user_id)
    .eq('role', 'comum')

  return NextResponse.json({ ok: true, id: data.id, slug: data.slug, cidade: cidadeFinal })
}
