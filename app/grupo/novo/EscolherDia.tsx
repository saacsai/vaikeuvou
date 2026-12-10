'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { type Promocao, fmtReais } from '@/lib/promocao'
import { fmtDiaRelativo } from '@/lib/grupo'

type Props = { localId: string; localNome: string; fotoUrl: string | null; promo: Promocao; dias: string[] }

export default function EscolherDia({ localId, localNome, fotoUrl, promo, dias }: Props) {
  const router = useRouter()
  const [dia, setDia] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState('')

  async function criar() {
    if (!dia) { setMsg('Escolha o dia.'); return }
    setEnviando(true)
    setMsg('')
    const res = await fetch('/api/grupos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local_id: localId, dia }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.id) { setEnviando(false); setMsg(json?.error ?? 'Erro ao criar o grupo.'); return }
    router.push(`/grupo/${json.id}`)
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
        <div className="relative aspect-[2.4/1] bg-gradient-to-br from-gray-700 to-gray-900">
          {fotoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fotoUrl} alt="" className="w-full h-full object-cover" />
          )}
        </div>
        <div className="p-5">
          <p className="text-2xl font-extrabold text-brand">{promo.desconto_pct}% off em grupo</p>
          {promo.regra && <p className="text-sm text-gray-700 mt-1">{promo.regra}</p>}
          <p className="text-sm text-gray-600 mt-2">
            Junte <b>{promo.tamanho_grupo} pessoas</b> (contando você) no {localNome}
            {promo.consumacao_minima != null && <> · consumação mínima de {fmtReais(promo.consumacao_minima)} por pessoa</>}.
          </p>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Que dia vocês vão?</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {dias.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => { setDia(d); setMsg('') }}
              className={`py-3 rounded-xl border text-sm font-semibold transition-colors ${dia === d ? 'bg-brand text-white border-brand' : 'bg-white text-gray-700 border-gray-200 hover:border-brand'}`}
            >
              {fmtDiaRelativo(d)}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-gray-400 mt-2">O desconto vale só no dia escolhido, até 23h59.</p>
      </div>

      {msg && <p className="text-sm text-red-500">{msg}</p>}

      <button
        onClick={criar}
        disabled={enviando || !dia}
        className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
      >
        {enviando ? 'Criando…' : 'Criar grupo e chamar a galera'}
      </button>
    </div>
  )
}
