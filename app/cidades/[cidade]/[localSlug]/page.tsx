import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getSupabase, getSupabaseAdmin } from '@/lib/supabase'
import { fmtDate } from '@/lib/slug'
import { getSession } from '@/lib/auth'
import { renderMiniMarkup } from '@/lib/miniMarkup'
import LocalVideo from '@/components/LocalVideo'

type Props = { params: Promise<{ cidade: string; localSlug: string }> }

// Página real do Local (maquete aprovada em
// vaikeuvou_pivot_b2b2c_curadoria.md, benchmarking TripAdvisor). Voucher e
// resenha ainda não existem — essa página não finge que existem.
export default async function LocalPage({ params }: Props) {
  const { cidade, localSlug } = await params
  const sb = getSupabase()
  const sbAdmin = getSupabaseAdmin()

  const { data: local } = await sb
    .from('locals')
    .select('*')
    .eq('slug', localSlug)
    .ilike('cidade', cidade)
    .eq('ativo', true)
    .single()

  if (!local) notFound()

  const session = await getSession()
  const ehDono = session?.user_id === local.dono_user_id

  const { data: eventos } = await sb
    .from('events')
    .select('id, title, slug, event_date, location')
    .eq('local_id', local.id)
    .order('event_date', { ascending: true })

  const { data: dono } = local.dono_user_id
    ? await sbAdmin.from('users').select('name').eq('id', local.dono_user_id).single()
    : { data: null }

  const { data: curador } = local.curador_user_id
    ? await sbAdmin.from('users').select('name').eq('id', local.curador_user_id).single()
    : { data: null }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
        <a href="https://vaikeuvou.app">
          <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-9 w-auto" />
        </a>
        <a href={`/`} className="text-sm font-semibold text-gray-500 hover:text-brand">
          {cidade.charAt(0).toUpperCase() + cidade.slice(1)}
        </a>
      </div>

      <div className="max-w-5xl mx-auto px-4">
        <div className="relative h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-gray-700 to-gray-900 mb-6">
          {local.foto_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={local.foto_url} alt="" className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
            {local.categoria && (
              <span className="absolute top-5 left-6 text-[11px] font-bold uppercase tracking-wide text-[#FFD9AE]">{local.categoria}</span>
            )}
            <h1 className="text-3xl font-extrabold text-white">{local.nome}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 pb-16 grid grid-cols-1 md:grid-cols-[1fr_320px] gap-10">
        <div>
          {local.descricao && (
            <div className="mb-8">
              <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400 mb-2">Sobre o local</p>
              <p className="text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMiniMarkup(local.descricao) }} />
              {dono?.name && (
                <p className="text-xs text-gray-400 mt-3">
                  {dono.name}, dono{curador?.name ? ` · cadastrado por ${curador.name}, curador de ${cidade}` : ''}
                </p>
              )}
            </div>
          )}

          {local.video_url && (
            <div className="mb-8">
              <LocalVideo url={local.video_url} />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">Eventos neste local</p>
              {ehDono && (
                <span className="flex items-center gap-3">
                  <a href={`https://live.vaikeuvou.app/painel-local/${local.id}`} className="text-xs font-semibold text-gray-500 hover:text-gray-700">
                    Painel
                  </a>
                  <a href="/criar-evento" className="text-xs font-semibold text-[#FF6600] hover:text-brand-dark">
                    + Criar evento
                  </a>
                </span>
              )}
            </div>
            {!eventos || eventos.length === 0 ? (
              <p className="text-gray-400 text-sm">Nenhum evento marcado por aqui ainda.</p>
            ) : (
              <div className="space-y-2.5">
                {eventos.map(evento => (
                  <a key={evento.id} href={`/e/${evento.slug}`} className="flex items-center gap-3 border border-gray-100 rounded-xl px-4 py-3 hover:bg-gray-50">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{evento.title}</p>
                      <p className="text-xs text-gray-400">{fmtDate(evento.event_date)}</p>
                    </div>
                    <span className="text-gray-300">›</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 h-fit space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">Informações</p>
          {local.endereco && <InfoRow label="Endereço" valor={local.endereco} />}
          {local.horario && <InfoRow label="Horário" valor={local.horario} />}
          {local.contato && <InfoRow label="Contato" valor={local.contato} />}
          {local.link && <InfoRow label="Site/Instagram" valor={local.link} link />}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, valor, link }: { label: string; valor: string; link?: boolean }) {
  return (
    <div className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400 mb-0.5">{label}</p>
      {link ? (
        <a href={valor.startsWith('http') ? valor : `https://${valor}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#FF6600]">
          {valor}
        </a>
      ) : (
        <p className="text-sm text-gray-800">{valor}</p>
      )}
    </div>
  )
}
