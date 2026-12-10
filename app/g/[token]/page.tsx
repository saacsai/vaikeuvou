import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { carregarGrupo } from '@/lib/grupoDados'
import { fmtReais, hojeSP } from '@/lib/promocao'
import { fmtDiaRelativo, fmtDiaCurto, primeiroNome } from '@/lib/grupo'
import CabecalhoApp from '@/components/CabecalhoApp'
import AppFooter from '@/components/AppFooter'
import EuVou from './EuVou'

type Props = { params: Promise<{ token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const dados = await carregarGrupo({ token })
  if (!dados) return {}
  const quem = primeiroNome(dados.membros.find(m => m.user_id === dados.grupo.anfitriao_user_id)?.users?.name)
  return {
    title: `${quem} te chamou pro ${dados.local.nome} — vaikeuvou`,
    description: `${dados.promo.desconto_pct}% off se o grupo fechar ${dados.promo.tamanho_grupo} pessoas · ${fmtDiaCurto(dados.grupo.dia)}`,
    openGraph: dados.local.foto_url ? { images: [dados.local.foto_url] } : undefined,
  }
}

// Link que o anfitrião manda pros amigos. Público (dá pra ver sem conta);
// "Eu vou" pede login/cadastro e volta pra cá.
export default async function ConviteGrupoPage({ params }: Props) {
  const { token } = await params
  const dados = await carregarGrupo({ token })
  if (!dados) notFound()
  const { grupo, local, promo, membros } = dados

  const session = await getSession()
  if (session && membros.some(m => m.user_id === session.user_id)) redirect(`/grupo/${grupo.id}`)

  const quem = primeiroNome(membros.find(m => m.user_id === grupo.anfitriao_user_id)?.users?.name)
  const faltam = Math.max(0, promo.tamanho_grupo - membros.length)
  const bloqueio =
    grupo.status === 'cancelado' ? `${quem} cancelou esse convite.`
    : grupo.status === 'completo' || faltam === 0 ? 'Esse grupo já fechou — não cabe mais ninguém.'
    : grupo.dia < hojeSP() ? 'O dia desse convite já passou.'
    : null

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-8">
        <CabecalhoApp trilha={[{ label: 'Convite' }]} usuario={session?.users} />

        <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-sm mb-6">
          <div className="relative aspect-[2.4/1] bg-gradient-to-br from-gray-700 to-gray-900">
            {local.foto_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={local.foto_url} alt="" className="w-full h-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-5">
              <p className="text-2xl font-extrabold text-white">{local.nome}</p>
            </div>
          </div>
          <div className="p-5 space-y-3">
            <p className="text-lg text-gray-800">
              <b>{quem}</b> te chamou pra ir <b>{fmtDiaRelativo(grupo.dia)}</b>{fmtDiaRelativo(grupo.dia) !== fmtDiaCurto(grupo.dia) && <> ({fmtDiaCurto(grupo.dia)})</>}.
            </p>
            <p className="text-sm text-gray-600">
              Se o grupo fechar <b>{promo.tamanho_grupo} pessoas</b>, todo mundo ganha <b className="text-brand">{promo.desconto_pct}% de desconto</b>
              {promo.regra ? <> — {promo.regra}</> : null}.
              {promo.consumacao_minima != null && <> Consumação mínima de {fmtReais(promo.consumacao_minima)} por pessoa.</>}
            </p>
            {local.endereco && <p className="text-xs text-gray-500">📍 {local.endereco}</p>}

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <p className="text-sm font-semibold text-gray-700">{membros.length} de {promo.tamanho_grupo} confirmados</p>
                {!bloqueio && <p className="text-xs text-gray-400">falta{faltam > 1 ? 'm' : ''} {faltam}</p>}
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-brand rounded-full" style={{ width: `${Math.min(100, (membros.length / promo.tamanho_grupo) * 100)}%` }} />
              </div>
              <p className="text-xs text-gray-500 mt-2">{membros.map(m => primeiroNome(m.users?.name)).join(', ')}</p>
            </div>
          </div>
        </div>

        {bloqueio ? (
          <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-500 text-center">{bloqueio}</div>
        ) : (
          <EuVou grupoId={grupo.id} token={token} logado={!!session} />
        )}
      </div>
      <AppFooter />
    </div>
  )
}
