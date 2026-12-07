import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import CriarLocalClient from './CriarLocalClient'

export default async function CriarLocalPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/criar-local')

  return <CriarLocalClient />
}
