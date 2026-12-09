import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal, isAdminPhone } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import { urlLocal } from '@/lib/cidade'
import { ProfilePopover } from '@/components/AppHeaderNav'
import AppFooter from '@/components/AppFooter'

type LocalCard = {
  id: string; nome: string; slug: string; cidade: string | null; categoria: string | null
  foto_url: string | null; ativo: boolean; dono_user_id: string; curador_user_id: string | null
}

const CAMPOS = 'id, nome, slug, cidade, categoria, foto_url, ativo, dono_user_id, curador_user_id'

// Mesmo padrão de /meus-convites: card por Local com "Ver local" e "Painel".
// As seções de voucher do perfil comum ("Locais que convidei"/"Locais que
// vou") entram aqui quando o convite em grupo existir — ver
// vaikeuvou_voucher_spec.md.
export default async function MeusLocaisPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/meus-locais')

  const user = session.users
  const sb = getSupabaseAdmin()
  const ehAdmin = isAdminPhone(user.phone) || user.role === 'superadmin'

  const { data: meus } = await sb
    .from('locals').select(CAMPOS)
    .eq('dono_user_id', session.user_id)
    .order('created_at', { ascending: false })

  // Curador/vendedor enxerga os Locais que cadastrou pros outros (edição em
  // cascata). Admin enxerga todos.
  const cuidoQuery = sb.from('locals').select(CAMPOS).neq('dono_user_id', session.user_id).order('created_at', { ascending: false })
  const { data: cuido } = ehAdmin ? await cuidoQuery : await cuidoQuery.eq('curador_user_id', session.user_id)

  const podeCriarPost     = canAccessPautas(user)
  const podeConvidarLocal = canInviteLocal(user)
  const vazio = !meus?.length && !cuido?.length

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-8">

          <div className="flex flex-col md:flex-row md:items-center gap-x-2 gap-y-1">
            <div className="flex items-center justify-between md:contents">
              <a href="https://vaikeuvou.app" className="flex-shrink-0">
                <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] md:h-[47px] w-auto -mt-[25px]" />
              </a>
              <div className="flex items-center gap-1 md:hidden">
                <ProfilePopover userName={user.name} userAvatar={user.avatar_url} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
              </div>
            </div>
            <div className="flex items-center gap-x-2 flex-wrap md:flex-1">
              <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
              <span className="text-brand font-bold text-[25px] whitespace-nowrap">Meus locais</span>
            </div>
            <div className="hidden md:flex items-center gap-1 flex-shrink-0">
              <ProfilePopover userName={user.name} userAvatar={user.avatar_url} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
            </div>
          </div>

          {podeConvidarLocal && (
            <a
              href="/convidar-local"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-base uppercase tracking-wide transition-colors"
            >
              + Convidar Local
            </a>
          )}

          {vazio ? (
            <div className="max-w-md mx-auto bg-white border border-gray-100 rounded-xl p-8 text-center">
              <p className="text-3xl mb-2">📍</p>
              <p className="text-gray-500 text-sm">Nenhum Local por aqui ainda.</p>
              <p className="text-gray-400 text-xs mt-1">Locais entram no vaikeuvou por convite do curador da sua cidade.</p>
            </div>
          ) : (
            <>
              {!!meus?.length && <LocalSection titulo="Meus locais" locais={meus} />}
              {!!cuido?.length && <LocalSection titulo={ehAdmin ? 'Todos os Locais (admin)' : 'Locais que você cuida'} locais={cuido} />}
            </>
          )}
        </div>
      </div>
      <AppFooter />
    </div>
  )
}

function LocalSection({ titulo, locais }: { titulo: string; locais: LocalCard[] }) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{titulo}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {locais.map(l => (
          <div key={l.id} className={`bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm ${l.ativo ? '' : 'opacity-70'}`}>
            <div className="relative aspect-[2.4/1] bg-gradient-to-br from-gray-700 to-gray-900">
              {l.foto_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.foto_url} alt="" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-gray-900 truncate">{l.nome}</p>
                {!l.ativo && (
                  <span className="flex-shrink-0 px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 text-[9px] font-bold uppercase tracking-wide">Inativo</span>
                )}
              </div>
              <p className="text-gray-400 text-xs mt-0.5 truncate">
                {[l.categoria, l.cidade].filter(Boolean).join(' · ')}
              </p>
              <div className="flex gap-2 mt-4">
                <a
                  href={`/painel-local/${l.id}`}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide text-center"
                >
                  Painel
                </a>
                {l.cidade && l.ativo && (
                  <a
                    href={urlLocal(l.cidade, l.slug)}
                    target="_blank"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center"
                  >
                    Ver local
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
