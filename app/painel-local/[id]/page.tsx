import { notFound, redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal, canManageLocal } from '@/lib/auth'
import { getSupabaseAdmin, type Local } from '@/lib/supabase'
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

  return (
    <PainelLocalClient
      local={local as Local}
      eventos={eventos ?? []}
      ehDono={session.user_id === local.dono_user_id}
      userName={session.users.name}
      userAvatar={session.users.avatar_url}
      podeCriarPost={canAccessPautas(session.users)}
      podeConvidarLocal={canInviteLocal(session.users)}
    />
  )
}
