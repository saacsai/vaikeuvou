import { notFound, redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import type { Promocao } from '@/lib/promocao'
import { diasDisponiveis } from '@/lib/grupo'
import CabecalhoApp from '@/components/CabecalhoApp'
import AppFooter from '@/components/AppFooter'
import EscolherDia from './EscolherDia'

type Props = { searchParams: Promise<{ local?: string }> }

// Passo 1 do convite em grupo: quem convida escolhe o dia. Vem do botão
// "Montar meu grupo" da página pública do Local (no subdomínio da cidade).
export default async function NovoGrupoPage({ searchParams }: Props) {
  const { local: localId } = await searchParams
  if (!localId) notFound()

  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(`/grupo/novo?local=${localId}`)}`)

  const sb = getSupabaseAdmin()
  const { data: local } = await sb.from('locals').select('id, nome, foto_url, ativo').eq('id', localId).maybeSingle()
  if (!local?.ativo) notFound()

  const { data: promo } = await sb.from('promocoes_local').select('*').eq('local_id', local.id).eq('ativa', true).maybeSingle()
  const dias = promo ? diasDisponiveis(promo as Promocao) : []

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-8">
        <CabecalhoApp
          trilha={[{ label: local.nome }, { label: 'Montar grupo' }]}
          usuario={session.users}
          podeCriarPost={canAccessPautas(session.users)}
          podeConvidarLocal={canInviteLocal(session.users)}
        />
        {!promo || !dias.length ? (
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-6 text-center text-sm text-gray-500">
            {promo ? 'A promoção desse local não tem mais dias disponíveis.' : 'Esse local não tem promoção ativa agora.'}
          </div>
        ) : (
          <EscolherDia localId={local.id} localNome={local.nome} fotoUrl={local.foto_url} promo={promo as Promocao} dias={dias} />
        )}
      </div>
      <AppFooter />
    </div>
  )
}
