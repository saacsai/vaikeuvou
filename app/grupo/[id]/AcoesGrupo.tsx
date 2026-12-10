'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Props = {
  grupoId: string
  ehAnfitriao: boolean
  aberto: boolean
  link: string
  whatsapp: string
  linkLocal: string | null
}

export default function AcoesGrupo({ grupoId, ehAnfitriao, aberto, link, whatsapp, linkLocal }: Props) {
  const router = useRouter()
  const [copiado, setCopiado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState('')

  function copiar() {
    navigator.clipboard.writeText(link)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  async function agir(acao: 'sair' | 'cancelar') {
    setEnviando(true)
    setMsg('')
    const res = await fetch(`/api/grupos/${grupoId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao }),
    })
    const json = await res.json().catch(() => null)
    setEnviando(false)
    setConfirmando(false)
    if (!res.ok) { setMsg(json?.error ?? 'Erro. Tente novamente.'); router.refresh(); return }
    if (acao === 'sair') router.push('/meus-locais')
    else router.refresh()
  }

  const btnSec = 'px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide'

  return (
    <div className="space-y-4">
      {aberto && (
        <div className="space-y-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
            {ehAnfitriao ? 'Chame a galera — o desconto só libera com o grupo completo' : 'Ajude a fechar o grupo'}
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsapp)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full py-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-bold text-base uppercase tracking-wide transition-colors"
          >
            Mandar no WhatsApp
          </a>
          <div className="flex gap-2">
            <input readOnly value={link} className="flex-1 min-w-0 bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-500 font-mono outline-none" />
            <button onClick={copiar} className={btnSec}>{copiado ? 'Copiado!' : 'Copiar'}</button>
          </div>
        </div>
      )}

      {msg && <p className="text-sm text-red-500">{msg}</p>}

      <div className="flex flex-wrap items-center gap-2 pt-2">
        {linkLocal && <a href={linkLocal} target="_blank" className={btnSec}>Ver local</a>}
        {aberto && !confirmando && (
          <button onClick={() => setConfirmando(true)} className="px-4 py-2 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50 uppercase tracking-wide">
            {ehAnfitriao ? 'Cancelar convite' : 'Sair do grupo'}
          </button>
        )}
      </div>

      {confirmando && (
        <div className="bg-red-50 rounded-lg p-3 space-y-2">
          <p className="text-sm text-red-700">
            {ehAnfitriao ? 'Cancelar o convite? O grupo acaba pra todo mundo.' : 'Sair do grupo? Sua vaga volta a ficar aberta.'}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => agir(ehAnfitriao ? 'cancelar' : 'sair')}
              disabled={enviando}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wide"
            >
              {enviando ? 'Aguarde…' : ehAnfitriao ? 'Sim, cancelar' : 'Sim, sair'}
            </button>
            <button onClick={() => setConfirmando(false)} className={btnSec}>Voltar</button>
          </div>
        </div>
      )}
    </div>
  )
}
