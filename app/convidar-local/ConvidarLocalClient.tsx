'use client'

import { useState } from 'react'
import Image from 'next/image'
import AppFooter from '@/components/AppFooter'

type Tipo = 'comercial' | 'atracao'

export default function ConvidarLocalClient() {
  const [tipo, setTipo] = useState<Tipo>('comercial')
  const [nomeSugerido, setNomeSugerido] = useState('')
  const [cidadeSugerida, setCidadeSugerida] = useState('')
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')
  const [link, setLink] = useState('')
  const [copiado, setCopiado] = useState(false)

  async function gerar() {
    setSaving(true)
    setErro('')
    const res = await fetch('/api/convites-local', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome_sugerido: nomeSugerido, cidade_sugerida: cidadeSugerida, tipo }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json) { setErro(json?.error ?? 'Erro ao gerar convite.'); setSaving(false); return }

    const base = typeof window !== 'undefined' ? window.location.origin : 'https://live.vaikeuvou.app'
    setLink(`${base}/convite/${json.token}`)
    setSaving(false)
  }

  function copiar() {
    navigator.clipboard.writeText(link)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 flex flex-col items-center px-4 py-8 md:px-8">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <a href="https://vaikeuvou.app" className="inline-block mb-5">
              <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] w-auto mx-auto" />
            </a>
            <h1 className="text-2xl font-extrabold text-gray-900">Convidar um Local</h1>
            <p className="text-gray-400 text-sm mt-1">
              Gera um link — manda você mesmo pra pessoa, pelo canal que já está conversando com ela.
            </p>
          </div>

          {link ? (
            <div className="space-y-4">
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-2">Link do convite</p>
                <p className="text-sm text-gray-700 break-all font-mono">{link}</p>
              </div>
              <button
                onClick={copiar}
                className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-base uppercase tracking-wide transition-colors"
              >
                {copiado ? 'Copiado!' : 'Copiar link'}
              </button>
              <button
                onClick={() => { setLink(''); setNomeSugerido(''); setCidadeSugerida(''); setTipo('comercial') }}
                className="w-full text-center text-sm text-gray-400 hover:text-gray-600"
              >
                Gerar outro convite
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Tipo de convite
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipo('comercial')}
                    className={`py-3 rounded-xl text-sm font-bold uppercase tracking-wide border transition-colors ${tipo === 'comercial' ? 'bg-brand text-white border-brand' : 'bg-white text-gray-500 border-gray-200'}`}
                  >
                    Local comercial
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipo('atracao')}
                    className={`py-3 rounded-xl text-sm font-bold uppercase tracking-wide border transition-colors ${tipo === 'atracao' ? 'bg-brand text-white border-brand' : 'bg-white text-gray-500 border-gray-200'}`}
                  >
                    Atração / Guia
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  {tipo === 'comercial'
                    ? 'Bar, restaurante, hotel — paga pra estar listado.'
                    : 'Praia, cachoeira, forte — grátis, o Guia cria passeios/pacotes depois.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Nome {tipo === 'atracao' ? 'da Atração' : 'do Local'} (opcional)
                </label>
                <input
                  type="text"
                  value={nomeSugerido}
                  onChange={e => setNomeSugerido(e.target.value)}
                  placeholder={tipo === 'atracao' ? 'Praia da Enseada' : 'Bar do Zé'}
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Cidade (opcional)
                </label>
                <input
                  type="text"
                  value={cidadeSugerida}
                  onChange={e => setCidadeSugerida(e.target.value)}
                  placeholder="Bertioga"
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
                />
              </div>

              {erro && <p className="text-red-500 text-sm">{erro}</p>}

              <button
                onClick={gerar}
                disabled={saving}
                className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
              >
                {saving ? 'Gerando…' : 'Gerar link de convite'}
              </button>
            </div>
          )}
        </div>
      </div>

      <AppFooter />
    </div>
  )
}
