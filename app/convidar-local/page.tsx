import { redirect } from 'next/navigation'
import { getSession, canInviteLocal } from '@/lib/auth'
import ConvidarLocalClient from './ConvidarLocalClient'

export default async function ConvidarLocalPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/convidar-local')
  if (!canInviteLocal(session.users)) redirect('/meus-convites')

  return <ConvidarLocalClient />
}
