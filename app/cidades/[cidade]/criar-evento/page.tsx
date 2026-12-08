import { redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import CriarClient from '@/app/criar/CriarClient'

type Props = { params: Promise<{ cidade: string }>; searchParams: Promise<{ local?: string }> }

// Criar evento aqui dentro é restrito a quem é dono (responsavel_local) de um
// Local ativo nesta cidade — diferente do /criar genérico, que continua aberto
// pra qualquer usuário logado (produto de ticketing original, intocado).
export default async function CriarEventoPage({ params, searchParams }: Props) {
  const { cidade } = await params
  const { local: localIdSelecionado } = await searchParams
  const session = await getSession()
  if (!session) redirect(`/login?next=/criar-evento`)

  const sb = getSupabaseAdmin()
  const { data: locais } = await sb
    .from('locals')
    .select('id, nome, cidade, categoria, endereco')
    .eq('dono_user_id', session.user_id)
    .ilike('cidade', cidade)
    .eq('ativo', true)

  if (!locais || locais.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="text-center space-y-3 max-w-sm">
          <div className="text-4xl">🔒</div>
          <h1 className="text-xl font-bold text-gray-900">Você ainda não tem um Local ativo em {cidade}</h1>
          <p className="text-gray-500 text-sm">Fale com o curador da cidade pra cadastrar seu Local antes de criar eventos.</p>
          <a href="/" className="inline-block text-brand font-semibold text-sm hover:text-brand-dark">← Voltar</a>
        </div>
      </div>
    )
  }

  const localEscolhido = locais.length === 1
    ? locais[0]
    : locais.find(l => l.id === localIdSelecionado)

  if (localEscolhido) {
    const local = localEscolhido
    return (
      <CriarClient
        userName={session.users.name}
        userAvatar={session.users.avatar_url}
        userBio={session.users.bio}
        userInstagram={session.users.instagram}
        termsAccepted={!!session.users.terms_accepted_at}
        podeCriarPost={canAccessPautas(session.users)}
        podeConvidarLocal={canInviteLocal(session.users)}
        local={{ id: local.id, nome: local.nome, cidade: local.cidade, endereco: local.endereco }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-xl font-bold text-gray-900 text-center">Criar evento em qual Local?</h1>
        <div className="space-y-2.5">
          {locais.map(local => (
            <a
              key={local.id}
              href={`/criar-evento?local=${local.id}`}
              className="block border border-gray-200 rounded-xl px-4 py-3 hover:bg-gray-50"
            >
              <p className="font-semibold text-sm text-gray-900">{local.nome}</p>
              {local.categoria && <p className="text-xs text-gray-400">{local.categoria}</p>}
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
