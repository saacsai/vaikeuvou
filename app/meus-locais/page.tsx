import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getSession, canAccessPautas, canInviteLocal, isAdminPhone } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import { urlLocal } from '@/lib/cidade'
import { hojeSP, somarDias } from '@/lib/promocao'
import { fmtDiaRelativo } from '@/lib/grupo'
import { ProfilePopover } from '@/components/AppHeaderNav'
import AppFooter from '@/components/AppFooter'

type LocalCard = {
  id: string; nome: string; slug: string; cidade: string | null; categoria: string | null
  foto_url: string | null; ativo: boolean; dono_user_id: string; curador_user_id: string | null
}

const CAMPOS = 'id, nome, slug, cidade, categoria, foto_url, ativo, dono_user_id, curador_user_id'

type GrupoCard = {
  id: string; dia: string; status: 'aberto' | 'completo' | 'cancelado'; anfitriao_user_id: string
  locals: { nome: string; slug: string; cidade: string | null; foto_url: string | null; ativo: boolean } | null
  promocoes_local: { desconto_pct: number; tamanho_grupo: number } | null
  grupo_voucher_membros: { count: number }[]
}

// Mesmo padrão de /meus-convites: card por Local com "Ver local" e "Painel".
// Perfil comum ganha "Locais que convidei" (grupos em que é anfitrião) e
// "Locais que vou" (grupos em que entrou pelo link) — vaikeuvou_voucher_spec.md.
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

  // Grupos de desconto: de hoje pra frente + os 30 últimos dias, sem os cancelados.
  const { data: participacoes } = await sb
    .from('grupo_voucher_membros')
    .select('grupo_id')
    .eq('user_id', session.user_id)
  const idsGrupos = (participacoes ?? []).map(p => p.grupo_id)
  const { data: grupos } = idsGrupos.length
    ? await sb
        .from('grupos_voucher')
        .select('id, dia, status, anfitriao_user_id, locals(nome, slug, cidade, foto_url, ativo), promocoes_local(desconto_pct, tamanho_grupo), grupo_voucher_membros(count)')
        .in('id', idsGrupos)
        .neq('status', 'cancelado')
        .gte('dia', somarDias(hojeSP(), -30))
        .order('dia', { ascending: true })
    : { data: [] }
  const listaGrupos = (grupos ?? []) as unknown as GrupoCard[]
  const convidei = listaGrupos.filter(g => g.anfitriao_user_id === session.user_id)
  const vou      = listaGrupos.filter(g => g.anfitriao_user_id !== session.user_id)

  const podeCriarPost     = canAccessPautas(user)
  const podeConvidarLocal = canInviteLocal(user)
  const vazio = !meus?.length && !cuido?.length && !listaGrupos.length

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
              <p className="text-gray-400 text-xs mt-1">Quando você montar ou entrar num grupo de desconto, ele aparece aqui.</p>
            </div>
          ) : (
            <>
              {!!convidei.length && <GrupoSection titulo="Locais que convidei" grupos={convidei} />}
              {!!vou.length && <GrupoSection titulo="Locais que vou" grupos={vou} />}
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


function GrupoSection({ titulo, grupos }: { titulo: string; grupos: GrupoCard[] }) {
  const hoje = hojeSP()
  return (
    <div className="space-y-4">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{titulo}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {grupos.map(g => {
          const total = g.grupo_voucher_membros[0]?.count ?? 0
          const tamanho = g.promocoes_local?.tamanho_grupo ?? total
          const passou = g.dia < hoje
          const selo = g.status === 'completo'
            ? (passou ? { txt: 'Encerrado', cls: 'bg-gray-100 text-gray-400' } : { txt: 'Grupo fechado', cls: 'bg-green-50 text-green-700' })
            : (passou ? { txt: 'Não fechou', cls: 'bg-gray-100 text-gray-400' } : { txt: `${total}/${tamanho}`, cls: 'bg-amber-50 text-amber-700' })
          return (
            <div key={g.id} className={`bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm ${passou ? 'opacity-70' : ''}`}>
              <div className="relative aspect-[2.4/1] bg-gradient-to-br from-gray-700 to-gray-900">
                {g.locals?.foto_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.locals.foto_url} alt="" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-gray-900 truncate">{g.locals?.nome}</p>
                  <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${selo.cls}`}>{selo.txt}</span>
                </div>
                <p className="text-gray-400 text-xs mt-0.5 truncate">
                  {fmtDiaRelativo(g.dia)} · {g.promocoes_local?.desconto_pct}% off · grupo de {tamanho}
                </p>
                <div className="flex gap-2 mt-4">
                  <a
                    href={`/grupo/${g.id}`}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide text-center"
                  >
                    Painel
                  </a>
                  {g.locals?.cidade && g.locals.ativo && (
                    <a
                      href={urlLocal(g.locals.cidade, g.locals.slug)}
                      target="_blank"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center"
                    >
                      Ver local
                    </a>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
