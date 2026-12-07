import { redirect } from 'next/navigation'
import { getSession, canCreateLocal } from '@/lib/auth'
import CriarLocalClient from './CriarLocalClient'

export default async function CriarLocalPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/criar-local')
  // Criar Local é cobrado (com abono negociado caso a caso) — não é
  // autosserviço aberto, só pra quem o admin indicou (ver lib/auth.ts).
  if (!canCreateLocal(session.users)) redirect('/meus-convites')

  return <CriarLocalClient />
}
