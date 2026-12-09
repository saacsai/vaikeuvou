import { createClient } from '@supabase/supabase-js'

const url  = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export function getSupabase() {
  return createClient(url, anon)
}

export function getSupabaseAdmin() {
  return createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export type Event = {
  id: string
  title: string
  slug: string
  event_date: string
  event_date_fim: string | null
  duration_minutes: number | null
  location: string | null
  description: string | null
  /** Descrição neutra do evento (o que é, o que esperar) — diferente de
   *  `description`, que é o recado pessoal do anfitrião exibido como citação. */
  descricao_evento: string | null
  bg_image_url: string | null
  external_url: string | null
  external_url_label: string | null
  video_url: string | null
  max_depth: number
  creator_phone: string
  edit_token: string
  created_at: string
  user_id: string | null
  guest_list_unlocked_at: string | null
  date_changes_count: number
  lat: number | null
  lng: number | null
  checkin_reminder_sent_at: string | null
  cidade: string | null
  valor: number | null
  descricao_pacote: string | null
  programacao: string | null
  comissao_percentual: number
  max_parcelas: number
  divulgar_blog: boolean
  vagas_minimas: number | null
  vagas_maximas: number | null
  data_viabilizacao: string | null
  viabilizacao_confirmada_em: string | null
  cancelado_em: string | null
  motivo_cancelamento: string | null
  adiado_em: string | null
  motivo_adiamento: string | null
  data_a_definir: boolean
  organizador_nome: string | null
  organizador_descricao: string | null
  organizador_endereco: string | null
  organizador_contato: string | null
  organizador_horario: string | null
  organizador_link: string | null
  /** Preenchido = evento oferece troca de produto por vantagem (ex: "10 latinhas + 10 PET") */
  produto_descricao: string | null
  /** O que a pessoa ganha em troca (ex: "Fila preferencial", "Muda de árvore de brinde") */
  produto_vantagem: string | null
  /** Evento pendurado dentro de um Local (ver tipo Local) — nullable, evento
   *  continua existindo sozinho sem isso. */
  local_id: string | null
}

export type Local = {
  id: string
  slug: string
  nome: string
  cidade: string | null
  categoria: string | null
  descricao: string | null
  endereco: string | null
  contato: string | null
  horario: string | null
  link: string | null
  foto_url: string | null
  /** YouTube/Shorts (toca embutido) ou Instagram (vira link) — ver lib/video.ts */
  video_url: string | null
  dono_user_id: string
  curador_user_id: string | null
  parent_local_id: string | null
  /** @deprecated Resquício do pipeline Local=WordPress, abandonado — ver
   *  vaikeuvou_pivot_b2b2c_curadoria.md. Não usado mais. */
  wp_post_id: number | null
  wp_post_url: string | null
  edit_token: string
  ativo: boolean
  /** 'comercial' paga pra estar listado; 'atracao' é grátis, mantida por um
   *  Guia em troca de poder criar eventos (passeio/pacote) vinculados. */
  tipo: 'comercial' | 'atracao'
  created_at: string
}

export type BlogBriefTipo = 'VaikeuFui' | 'Tendeu' | 'ProntoFalei' | 'VamoAi' | 'Revisar' | 'SouFa' | 'Local'
export type BlogBriefStatus = 'pendente' | 'gerado'

export type BlogBrief = {
  id: string
  tipo: BlogBriefTipo
  titulo: string
  ideias_centrais: string
  status: BlogBriefStatus
  event_id: string | null
  criado_por: string | null
  imagem_destacada_url: string | null
  created_at: string
}

export type Rsvp = {
  id: string
  event_id: string
  user_name: string
  user_phone: string
  /** Identidade de verdade quando confirmado logado (OAuth não garante
   *  telefone) — nullable, quem confirma anônimo não tem isso preenchido. */
  user_id: string | null
  parent_rsvp_id: string | null
  depth_level: number
  created_at: string
  checked_in_at: string | null
  checkin_lat: number | null
  checkin_lng: number | null
  checkin_verified: boolean
  pago: boolean
  valor_pago: number | null
  foto_url: string | null
  mensagem: string | null
  mp_payment_id: string | null
  vai_levar_produto: boolean
  produto_confirmado: boolean
  produto_confirmado_em: string | null
}
