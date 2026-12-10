import { notFound, redirect } from 'next/navigation'
import QRCode from 'qrcode'
import { getSession, canAccessPautas, canInviteLocal } from '@/lib/auth'
import { carregarGrupo } from '@/lib/grupoDados'
import { fmtReais, hojeSP } from '@/lib/promocao'
import { fmtDiaRelativo, fmtDiaCurto, primeiroNome, linkConvite, linkVoucher, mensagemWhatsApp, situacaoVoucher } from '@/lib/grupo'
import { urlLocal } from '@/lib/cidade'
import CabecalhoApp from '@/components/CabecalhoApp'
import AppFooter from '@/components/AppFooter'
import AcoesGrupo from './AcoesGrupo'

type Props = { params: Promise<{ id: string }> }

// Painel do grupo — "Locais que convidei"/"Locais que vou". Anfitrião vê o
// progresso pra cobrar os amigos e, quando o grupo fecha, o QR. Amigo vê o
// progresso, sem QR (spec: QR só no perfil de quem convidou).
export default async function GrupoPage({ params }: Props) {
  const { id } = await params
  const session = await getSession()
  if (!session) redirect(`/login?next=/grupo/${id}`)

  const dados = await carregarGrupo({ id })
  if (!dados) notFound()
  const { grupo, local, promo, membros } = dados

  const ehAnfitriao = grupo.anfitriao_user_id === session.user_id
  if (!ehAnfitriao && !membros.some(m => m.user_id === session.user_id)) redirect('/meus-locais')

  const faltam = Math.max(0, promo.tamanho_grupo - membros.length)
  const situacao = situacaoVoucher(grupo)
  const passou = grupo.dia < hojeSP()
  const qrSvg = ehAnfitriao && grupo.status === 'completo' && grupo.codigo_voucher
    ? await QRCode.toString(linkVoucher(grupo.codigo_voucher), { type: 'svg', margin: 1, width: 240 })
    : null

  const nomeAnfitriao = primeiroNome(membros.find(m => m.user_id === grupo.anfitriao_user_id)?.users?.name)

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-8">
        <CabecalhoApp
          trilha={[{ label: 'Meus locais', href: '/meus-locais' }, { label: local.nome }]}
          usuario={session.users}
          podeCriarPost={canAccessPautas(session.users)}
          podeConvidarLocal={canInviteLocal(session.users)}
        />

        <div className="rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
            {ehAnfitriao ? 'Seu grupo' : `Grupo de ${nomeAnfitriao}`} · {fmtDiaCurto(grupo.dia)}
          </p>
          <p className="text-2xl font-extrabold text-brand mt-1">{promo.desconto_pct}% off {fmtDiaRelativo(grupo.dia)}</p>
          {promo.regra && <p className="text-sm text-gray-700 mt-1">{promo.regra}</p>}
          {promo.consumacao_minima != null && <p className="text-xs text-gray-500 mt-1">Consumação mínima de {fmtReais(promo.consumacao_minima)} por pessoa.</p>}
          {local.endereco && <p className="text-xs text-gray-500 mt-1">📍 {local.endereco}</p>}

          <div className="mt-5">
            <div className="flex items-baseline justify-between mb-1.5">
              <p className="text-sm font-semibold text-gray-700">{membros.length} de {promo.tamanho_grupo} confirmados</p>
              {grupo.status === 'aberto' && !passou && <p className="text-xs text-gray-400">falta{faltam > 1 ? 'm' : ''} {faltam}</p>}
            </div>
            <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${Math.min(100, (membros.length / promo.tamanho_grupo) * 100)}%` }} />
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {membros.map(m => (
              <li key={m.user_id} className="flex items-center gap-2.5 text-sm">
                {m.users?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.users.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">{primeiroNome(m.users?.name).charAt(0)}</span>
                )}
                <span className="text-gray-800">{m.users?.name || 'Sem nome'}</span>
                {m.user_id === grupo.anfitriao_user_id && <span className="text-[9px] font-bold uppercase tracking-wide text-gray-400">quem convidou</span>}
              </li>
            ))}
            {grupo.status === 'aberto' && !passou && Array.from({ length: faltam }).map((_, i) => (
              <li key={`vaga-${i}`} className="flex items-center gap-2.5 text-sm text-gray-300">
                <span className="w-7 h-7 rounded-full border-2 border-dashed border-gray-200" />
                <span>vaga aberta</span>
              </li>
            ))}
          </ul>
        </div>

        {grupo.status === 'cancelado' && (
          <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-500 mb-6">Esse grupo foi cancelado.</div>
        )}

        {grupo.status === 'aberto' && passou && (
          <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-500 mb-6">O dia passou e o grupo não fechou — o desconto não foi liberado.</div>
        )}

        {grupo.status === 'completo' && (
          ehAnfitriao ? (
            <div className="rounded-2xl border-2 border-brand p-5 mb-6 text-center">
              <p className="text-xs font-bold text-brand uppercase tracking-wide">Grupo fechado 🎉</p>
              {situacao === 'expirado' ? (
                <p className="text-sm text-gray-500 mt-3">Esse voucher era de {fmtDiaCurto(grupo.dia)} e já expirou.</p>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mt-1">Mostre este QR no {local.nome} {fmtDiaRelativo(grupo.dia)}. Vale até 23h59.</p>
                  {qrSvg && <div className="w-60 h-60 mx-auto my-4 [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />}
                  <p className="font-mono text-lg tracking-widest text-gray-700">{grupo.codigo_voucher}</p>
                </>
              )}
            </div>
          ) : (
            <div className="bg-green-50 rounded-xl p-5 text-sm text-green-800 mb-6">
              Grupo fechado! O desconto vale {fmtDiaRelativo(grupo.dia)} até 23h59 — o QR fica com {nomeAnfitriao}.
            </div>
          )
        )}

        <AcoesGrupo
          grupoId={grupo.id}
          ehAnfitriao={ehAnfitriao}
          aberto={grupo.status === 'aberto' && !passou}
          link={linkConvite(grupo.token_convite)}
          whatsapp={mensagemWhatsApp({ dia: grupo.dia, local: local.nome, tamanho: promo.tamanho_grupo, desconto: promo.desconto_pct, token: grupo.token_convite })}
          linkLocal={local.cidade && local.ativo ? urlLocal(local.cidade, local.slug) : null}
        />
      </div>
      <AppFooter />
    </div>
  )
}
