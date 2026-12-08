'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import AppFooter from '@/components/AppFooter'

function LoginForm() {
  const router  = useRouter()
  const params  = useSearchParams()
  const next    = params.get('next') ?? ''
  const [phone, setPhone]   = useState('')
  const [saving, setSaving] = useState(false)
  const [erro,   setErro]   = useState('')

  async function enviar() {
    if (!phone.trim()) { setErro('Informe seu WhatsApp.'); return }
    setSaving(true)
    setErro('')

    const res = await fetch('/api/auth/enviar-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
    const json = await res.json()

    if (!res.ok) { setErro(json.error ?? 'Erro ao enviar.'); setSaving(false); return }

    const nextParam = next ? `&next=${encodeURIComponent(next)}` : ''
    router.push(`/login/verificar?p=${encodeURIComponent(phone)}${nextParam}`)
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 md:px-8">
        <div className="w-full max-w-sm md:max-w-4xl md:flex md:rounded-2xl md:shadow-xl md:overflow-hidden">

          {/* Foto + véu preto 5% (95% transparente) — só um leve escurecimento */}
          <div className="hidden md:block md:w-1/2 relative">
            <Image src="/como-funciona-hero.jpg" alt="" fill className="object-cover" />
            <div className="absolute inset-0 bg-black/5" />
          </div>

          <div className="w-full md:w-1/2 md:flex md:flex-col md:justify-center md:bg-white md:p-10 space-y-6">
            <div className="text-center">
              <a href="https://vaikeuvou.app" className="inline-block mb-5">
                <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] w-auto mx-auto" />
              </a>
              <h1 className="text-2xl font-extrabold text-gray-900">Entrar</h1>
              <p className="text-gray-400 text-sm mt-1">Entre com sua conta Google, Facebook, TikTok ou pelo WhatsApp</p>
            </div>

            <a
              href={`/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}`}
              className="w-full py-3.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-base transition-colors flex items-center justify-center gap-3"
            >
              <GoogleIcon className="w-5 h-5" />
              Entrar com o Google
            </a>

            <a
              href={`/api/auth/facebook${next ? `?next=${encodeURIComponent(next)}` : ''}`}
              className="w-full py-3.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-base transition-colors flex items-center justify-center gap-3"
            >
              <FacebookIcon className="w-5 h-5" />
              Entrar com o Facebook
            </a>

            <a
              href={`/api/auth/tiktok${next ? `?next=${encodeURIComponent(next)}` : ''}`}
              className="w-full py-3.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-base transition-colors flex items-center justify-center gap-3"
            >
              <TikTokIcon className="w-5 h-5" />
              Entrar com o TikTok
            </a>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400 uppercase tracking-wide">ou</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Seu WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && enviar()}
                  placeholder="11 99999-0000"
                  autoFocus
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
                />
              </div>

              {erro && <p className="text-red-500 text-sm">{erro}</p>}

              <button
                onClick={enviar}
                disabled={saving}
                className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors flex items-center justify-center gap-2"
              >
                {saving ? 'Enviando…' : (
                  <>
                    Enviar código
                    <SendIcon className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>

            <p className="text-center text-xs text-gray-400">
              Não tem conta? O código vai criar uma automaticamente. Ao continuar, você
              concorda com os{' '}
              <a href="https://vaikeuvou.app/termos-de-uso/" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">Termos de Uso</a>
              {' '}e a{' '}
              <a href="https://vaikeuvou.app/politica-de-privacidade/" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">Política de Privacidade</a>.
            </p>

            <div className="text-center">
              <a href="https://vaikeuvou.app" className="text-gray-400 text-sm hover:text-gray-600">← Voltar ao início</a>
            </div>
          </div>
        </div>
      </div>

      <AppFooter />
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.8 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.3-5.1l-6.6-5.6C29.6 35 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.6 5.1C9.6 39.6 16.3 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4 5.6l6.6 5.6C39.9 37 44 31 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  )
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path fill="#000000" d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"/>
    </svg>
  )
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  )
}
