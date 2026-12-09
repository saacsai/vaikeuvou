import { redirect, notFound } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import ConviteClient from './ConviteClient'

type Props = { params: Promise<{ token: string }> }

export default async function ConvitePage({ params }: Props) {
  const { token } = await params
  const session = await getSession()
  if (!session) redirect(`/login?next=/convite/${token}`)

  const sb = getSupabaseAdmin()
  const { data: convite } = await sb
    .from('convites_local')
    .select('nome_sugerido, cidade_sugerida, usado_em, tipo')
    .eq('token', token)
    .maybeSingle()

  if (!convite) notFound()

  return (
    <ConviteClient
      token={token}
      usado={!!convite.usado_em}
      nomeSugerido={convite.nome_sugerido}
      cidadeSugerida={convite.cidade_sugerida}
      tipo={convite.tipo as 'comercial' | 'atracao'}
      userName={session.users.name}
      userAvatar={session.users.avatar_url}
      podeCriarPost={canAccessPautas(session.users)}
      podeConvidarLocal={canInviteLocal(session.users)}
    />
  )
}
