import { redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal } from '@/lib/auth'
import CriarClient from './CriarClient'

export default async function CriarPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/criar')

  return (
    <CriarClient
      userName={session.users.name}
      userAvatar={session.users.avatar_url}
      userBio={session.users.bio}
      userInstagram={session.users.instagram}
      termsAccepted={!!session.users.terms_accepted_at}
      podeCriarPost={canAccessPautas(session.users)}
      podeConvidarLocal={canInviteLocal(session.users)}
    />
  )
}
