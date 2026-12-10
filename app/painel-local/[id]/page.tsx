import { notFound, redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal, canManageLocal } from '@/lib/auth'
import { getSupabaseAdmin, type Local } from '@/lib/supabase'
import { type Promocao, hojeSP } from '@/lib/promocao'
import PainelLocalClient from './PainelLocalClient'

type Props = { params: Promise<{ id: string }> }

// Painel do Local — mesmo papel do /dashboard do evento, mas protegido por
// sessão (dono, curador do Local ou admin), não só por link secreto: aqui se
// mexe em dado comercial (promoção/voucher) do estabelecimento.
export default async function PainelLocalPage({ params }: Props) {
  const { id } = await params
  const session = await getSession()
  if (!session) redirect(`/login?next=/painel-local/${id}`)

  const sb = getSupabaseAdmin()
  const { data: local } = await sb.from('locals').select('*').eq('id', id).maybeSingle()
  if (!local) notFound()
  if (!canManageLocal(session.users, local)) redirect('/meus-locais')

  const { data: eventos } = await sb
    .from('events')
    .select('id, title, slug, event_date, edit_token, location')
    .eq('local_id', local.id)
    .order('event_date', { ascending: false })

  const { data: promocoes } = await sb
    .from('promocoes_local')
    .select('*')
    .eq('local_id', local.id)
    .order('created_at', { ascending: false })
    .limit(11)
  const lista = (promocoes ?? []) as Promocao[]

  // Vouchers = grupos que fecharam (a métrica da tese em Bertioga). Por dia,
  // de hoje em diante, mostra também os grupos ainda montando.
  const { data: grupos } = await sb
    .from('grupos_voucher')
    .select('dia, status')
    .eq('local_id', local.id)
    .neq('status', 'cancelado')
  const hoje = hojeSP()
  const porDia = new Map<string, { dia: string; fechados: number; abertos: number }>()
  for (const g of grupos ?? []) {
    if (g.dia < hoje) continue
    const d = porDia.get(g.dia) ?? { dia: g.dia, fechados: 0, abertos: 0 }
    if (g.status === 'completo') d.fechados++
    else d.abertos++
    porDia.set(g.dia, d)
  }
  const vouchers = {
    total: (grupos ?? []).filter(g => g.status === 'completo').length,
    proximos: [...porDia.values()].sort((a, b) => a.dia.localeCompare(b.dia)),
  }

  return (
    <PainelLocalClient
      local={local as Local}
      eventos={eventos ?? []}
      promocaoAtiva={lista.find(p => p.ativa) ?? null}
      promocoesAnteriores={lista.filter(p => !p.ativa).slice(0, 10)}
      vouchers={vouchers}
      ehDono={session.user_id === local.dono_user_id}
      userName={session.users.name}
      userAvatar={session.users.avatar_url}
      podeCriarPost={canAccessPautas(session.users)}
      podeConvidarLocal={canInviteLocal(session.users)}
    />
  )
}
