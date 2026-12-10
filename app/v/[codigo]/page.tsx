import type { Metadata } from 'next'
import Image from 'next/image'
import { carregarGrupo } from '@/lib/grupoDados'
import { fmtReais } from '@/lib/promocao'
import { fmtDiaCurto, primeiroNome, situacaoVoucher } from '@/lib/grupo'

type Props = { params: Promise<{ codigo: string }> }

export const metadata: Metadata = { title: 'Validação de voucher — vaikeuvou', robots: { index: false } }

const VISUAL = {
  valido:   { icone: '✅', titulo: 'VÁLIDO HOJE',       cor: 'bg-green-600' },
  antes:    { icone: '⏳', titulo: 'AINDA NÃO VALE',    cor: 'bg-amber-500' },
  expirado: { icone: '❌', titulo: 'EXPIRADO',          cor: 'bg-red-600' },
  invalido: { icone: '❌', titulo: 'VOUCHER INVÁLIDO',  cor: 'bg-red-600' },
}

// O QR do anfitrião abre aqui. Público, sem login e sem "marcar como usado"
// (decisão da spec): o atendente só confere dia, regra e tamanho do grupo.
// Mostra só o primeiro nome de cada um — ajuda a conferir sem expor demais.
export default async function ValidarVoucherPage({ params }: Props) {
  const { codigo } = await params
  const dados = await carregarGrupo({ codigo })
  const situacao = dados ? situacaoVoucher(dados.grupo) : 'invalido'
  const v = VISUAL[situacao]

  return (
    <div className="min-h-screen bg-white text-gray-900 px-4 py-8">
      <div className="max-w-md mx-auto space-y-6">
        <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-9 w-auto" />

        <div className={`${v.cor} text-white rounded-2xl p-6 text-center`}>
          <p className="text-5xl">{v.icone}</p>
          <p className="text-2xl font-extrabold mt-2 tracking-wide">{v.titulo}</p>
          {dados && situacao === 'antes' && <p className="text-sm mt-1 opacity-90">Vale só em {fmtDiaCurto(dados.grupo.dia)}, até 23h59.</p>}
          {dados && situacao === 'expirado' && <p className="text-sm mt-1 opacity-90">Valia em {fmtDiaCurto(dados.grupo.dia)}.</p>}
          {dados && situacao === 'valido' && <p className="text-sm mt-1 opacity-90">Até 23h59 de hoje ({fmtDiaCurto(dados.grupo.dia)}).</p>}
        </div>

        {dados && dados.grupo.status === 'completo' && (
          <div className="border border-gray-100 rounded-2xl p-5 shadow-sm space-y-3">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{dados.local.nome}</p>
            <p className="text-3xl font-extrabold text-brand">{dados.promo.desconto_pct}% off</p>
            {dados.promo.regra && <p className="text-sm text-gray-700">{dados.promo.regra}</p>}
            <ul className="text-sm text-gray-600 space-y-0.5">
              <li>👥 Grupo de {dados.promo.tamanho_grupo} pessoas</li>
              {dados.promo.consumacao_minima != null && <li>💰 Consumação mínima de {fmtReais(dados.promo.consumacao_minima)} por pessoa</li>}
            </ul>
            <p className="text-sm text-gray-700 pt-2 border-t border-gray-100">
              {dados.membros.map(m => primeiroNome(m.users?.name)).join(', ')}
            </p>
            <p className="font-mono text-xs text-gray-400 tracking-widest">{dados.grupo.codigo_voucher}</p>
          </div>
        )}
      </div>
    </div>
  )
}
