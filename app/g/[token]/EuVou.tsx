'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function EuVou({ grupoId, token, logado }: { grupoId: string; token: string; logado: boolean }) {
  const router = useRouter()
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState('')

  const cls = 'flex items-center justify-center w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors'

  if (!logado) {
    return (
      <div className="space-y-2">
        <a href={`/login?next=${encodeURIComponent(`/g/${token}`)}`} className={cls}>Eu vou!</a>
        <p className="text-xs text-gray-400 text-center">Pra confirmar, entre com Google, Facebook ou seu WhatsApp — leva 10 segundos.</p>
      </div>
    )
  }

  async function confirmar() {
    setEnviando(true)
    setMsg('')
    const res = await fetch(`/api/grupos/${grupoId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'entrar', token }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) { setEnviando(false); setMsg(json?.error ?? 'Erro ao confirmar.'); router.refresh(); return }
    router.push(`/grupo/${grupoId}`)
  }

  return (
    <div className="space-y-2">
      <button onClick={confirmar} disabled={enviando} className={cls}>{enviando ? 'Confirmando…' : 'Eu vou!'}</button>
      {msg && <p className="text-sm text-red-500 text-center">{msg}</p>}
    </div>
  )
}
