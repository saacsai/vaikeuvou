import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { generateSlug } from '@/lib/slug'
import { getSession } from '@/lib/auth'
import { geocodeAddress } from '@/lib/geocode'
import { composeVamoAiBrief } from '@/lib/blogBrief'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const {
    title, event_date, event_date_fim, duration_minutes, location, description, descricao_evento, max_depth, bg_image_url,
    video_url, external_url, external_url_label, cidade,
    valor, descricao_pacote, programacao, max_parcelas, divulgar_blog,
    produto_descricao, produto_vantagem,
    vagas_minimas, vagas_maximas, data_viabilizacao,
    organizador_nome, organizador_descricao, organizador_endereco,
    organizador_contato, organizador_horario, organizador_link,
    local_id,
  } = await req.json()

  if (!title || !event_date) {
    return NextResponse.json({ error: 'título e data são obrigatórios' }, { status: 400 })
  }

  // Quórum obrigatório exceto checkout externo (organizador controla por
  // fora) — nunca confiar só na validação do cliente.
  if (!external_url) {
    if (!vagas_minimas || !vagas_maximas || !data_viabilizacao) {
      return NextResponse.json({ error: 'Vagas mínimas, máximas e data de viabilização são obrigatórias.' }, { status: 400 })
    }
    if (Number(vagas_minimas) > Number(vagas_maximas)) {
      return NextResponse.json({ error: 'O mínimo de vagas não pode ser maior que o máximo.' }, { status: 400 })
    }
    if (data_viabilizacao >= event_date) {
      return NextResponse.json({ error: 'A data de viabilização precisa ser antes da data do evento.' }, { status: 400 })
    }
  }

  const phone = session.users.phone
  const sb    = getSupabaseAdmin()

  // Evento vinculado a Local (criado em /cidades/[cidade]/criar-evento) —
  // nunca confia no local_id do cliente sem checar que o dono da sessão é
  // o dono_user_id do Local e que ele está ativo.
  if (local_id) {
    const { data: local } = await sb
      .from('locals')
      .select('id, dono_user_id, ativo')
      .eq('id', local_id)
      .single()

    if (!local || !local.ativo || local.dono_user_id !== session.user_id) {
      return NextResponse.json({ error: 'Local inválido.' }, { status: 403 })
    }
  }

  // Comissão não é definida pelo organizador — é combinada por cliente no
  // admin (app/admin/usuarios). Sem configuração, cobra o padrão de 15%.
  const { data: usuario } = await sb
    .from('users')
    .select('comissao_percentual')
    .eq('id', session.user_id)
    .single()
  const comissaoPercentual = usuario?.comissao_percentual ?? 15

  let slug      = generateSlug(title)
  let tentativas = 0
  while (tentativas < 3) {
    const { data: existente } = await sb.from('events').select('id').eq('slug', slug).single()
    if (!existente) break
    slug = generateSlug(title)
    tentativas++
  }

  // Opt-in de divulgação no blog só faz sentido pra evento "Aberto"
  // (max_depth 999) — ignora silenciosamente se vier true sem isso.
  const divulgarBlogFinal = (max_depth ?? 2) === 999 ? !!divulgar_blog : false

  // #VamoAí? credita quem organiza no post — sem isso não tem como escrever
  // a seção "Quem está organizando?" (ver PERFIL_CRIADOR.md).
  if (divulgarBlogFinal && !organizador_nome?.trim()) {
    return NextResponse.json({ error: 'Preencha o nome do organizador pra divulgar no blog.' }, { status: 400 })
  }

  const { data, error } = await sb
    .from('events')
    .insert({
      title,
      slug,
      event_date,
      event_date_fim:       event_date_fim || null,
      duration_minutes:     duration_minutes || null,
      location:            location || null,
      description:         description || null,
      descricao_evento:     descricao_evento || null,
      max_depth:            max_depth ?? 2,
      bg_image_url:         bg_image_url || null,
      video_url:            video_url || null,
      external_url:         external_url || null,
      external_url_label:   external_url_label || null,
      cidade:               cidade || null,
      valor:                valor || null,
      descricao_pacote:     descricao_pacote || null,
      programacao:          programacao || null,
      produto_descricao:    produto_descricao || null,
      produto_vantagem:     produto_vantagem || null,
      comissao_percentual:  comissaoPercentual,
      max_parcelas:         max_parcelas || 3,
      divulgar_blog:        divulgarBlogFinal,
      vagas_minimas:        vagas_minimas || null,
      vagas_maximas:        vagas_maximas || null,
      data_viabilizacao:    data_viabilizacao || null,
      organizador_nome:       organizador_nome || null,
      organizador_descricao:  organizador_descricao || null,
      organizador_endereco:   organizador_endereco || null,
      organizador_contato:    organizador_contato || null,
      organizador_horario:    organizador_horario || null,
      organizador_link:       organizador_link || null,
      creator_phone: phone,
      user_id:       session.user_id,
      local_id:      local_id || null,
    })
    .select('id, slug, edit_token')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Erro ao criar evento' }, { status: 500 })
  }

  // Entra na fila editorial pra virar post #VamoAí? — sem IA nenhuma aqui,
  // só compõe o brief a partir dos dados do evento (ver PERFIL_CRIADOR.md e
  // app/admin/pautas). O processamento de verdade é manual, via Claude Code.
  if (divulgarBlogFinal) {
    await sb.from('blog_briefs').insert({
      tipo: 'VamoAi',
      titulo: title,
      ideias_centrais: composeVamoAiBrief({
        event_date, location, description, descricao_evento, cidade, valor, slug: data.slug,
        organizador_nome, organizador_descricao, organizador_endereco,
        organizador_contato, organizador_horario, organizador_link,
      }),
      status: 'pendente',
      event_id: data.id,
    })
  }

  // Fecha qualquer geração de imagem por IA feita em /criar antes do evento
  // existir (por isso fica com event_id nulo até aqui) — sem isso, a
  // geração ficava "pending" pra sempre e reaparecia como recuperável na
  // criação do PRÓXIMO evento, mesmo já tendo sido usada (ou descartada)
  // neste. A que tiver a mesma URL usada como capa vira "approved" e ganha
  // o event_id; qualquer outra pendente do usuário vira "rejected" (o
  // upload em /criar só permite decidir uma imagem por vez, então nunca
  // deveria sobrar mais de uma, mas resolve todas por segurança).
  const { data: pendentes } = await sb
    .from('ai_image_generations')
    .select('id, url, storage_path')
    .eq('user_id', session.user_id)
    .eq('status', 'pending')
    .is('event_id', null)

  if (pendentes && pendentes.length > 0) {
    for (const gen of pendentes) {
      if (bg_image_url && gen.url === bg_image_url) {
        await sb.from('ai_image_generations').update({ status: 'approved', event_id: data.id }).eq('id', gen.id)
      } else {
        await sb.from('ai_image_generations').update({ status: 'rejected' }).eq('id', gen.id)
        await sb.storage.from('event-headers').remove([gen.storage_path])
      }
    }
  }

  // Geocodificação best-effort — usada só pra verificar proximidade no
  // check-in, nunca bloqueia a criação do evento se falhar.
  if (location) {
    const geo = await geocodeAddress(location)
    if (geo) await sb.from('events').update({ lat: geo.lat, lng: geo.lng }).eq('id', data.id)
  }

  return NextResponse.json({ ok: true, slug: data.slug, edit_token: data.edit_token })
}
