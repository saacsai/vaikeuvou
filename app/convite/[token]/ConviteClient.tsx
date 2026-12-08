'use client'

import { useState } from 'react'
import Image from 'next/image'
import AppFooter from '@/components/AppFooter'

type Props = {
  token: string
  usado: boolean
  nomeSugerido: string | null
  cidadeSugerida: string | null
  tipo: 'comercial' | 'atracao'
}

export default function ConviteClient({ token, usado, nomeSugerido, cidadeSugerida, tipo }: Props) {
  const ehAtracao = tipo === 'atracao'
  const rotulo = ehAtracao ? 'Atração' : 'Local'
  const [nome,      setNome]      = useState(nomeSugerido ?? '')
  const [cidade,    setCidade]    = useState(cidadeSugerida ?? '')
  const [categoria, setCategoria] = useState('')
  const [descricao, setDescricao] = useState('')
  const [endereco,  setEndereco]  = useState('')
  const [contato,   setContato]   = useState('')
  const [horario,   setHorario]   = useState('')
  const [link,      setLink]      = useState('')
  const [fotoUrl,   setFotoUrl]   = useState('')
  const [saving,    setSaving]    = useState(false)
  const [erro,      setErro]      = useState('')
  const [ok,        setOk]        = useState(false)

  async function enviar() {
    if (!nome.trim() || !cidade.trim()) { setErro('Preencha pelo menos o nome e a cidade.'); return }
    setSaving(true)
    setErro('')

    const res = await fetch('/api/locais', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, nome, cidade, categoria, descricao, endereco, contato, horario, link, foto_url: fotoUrl }),
    })
    const json = await res.json().catch(() => null)

    if (!res.ok || !json) { setErro(json?.error ?? 'Erro ao cadastrar. Tente novamente.'); setSaving(false); return }

    setOk(true)
    setSaving(false)
  }

  if (usado) {
    return (
      <Shell>
        <div className="text-center space-y-3">
          <div className="text-4xl">⏳</div>
          <h1 className="text-xl font-bold">Esse convite já foi usado</h1>
          <p className="text-gray-500 text-sm">Fala com quem te mandou o link pra gerar um novo.</p>
        </div>
      </Shell>
    )
  }

  if (ok) {
    return (
      <Shell>
        <div className="text-center space-y-3">
          <div className="text-5xl">🎉</div>
          <h1 className="text-2xl font-bold">{rotulo} cadastrad{ehAtracao ? 'a' : 'o'}!</h1>
          <p className="text-gray-500 text-sm max-w-sm mx-auto">
            {nome} já está no ar em vaikeuvou.app. Agora você pode editar os dados e criar eventos vinculados a {ehAtracao ? 'ela' : 'ele'}{ehAtracao ? ' — tipo um passeio ou pacote' : ''}.
          </p>
          <a href="/meus-convites" className="inline-block text-brand font-semibold text-sm hover:text-brand-dark">
            Ir pros meus eventos
          </a>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="text-center mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900">Cadastrar {ehAtracao ? 'uma Atração' : 'seu Local'}</h1>
        <p className="text-gray-400 text-sm mt-1">
          {ehAtracao
            ? 'Você foi convidado a cuidar dessa atração no vaikeuvou — depois você cria passeios e pacotes vinculados a ela.'
            : 'Você foi convidado a colocar seu espaço no vaikeuvou.'}
        </p>
      </div>

      <div className="space-y-4">
        <Campo label={`Nome ${ehAtracao ? 'da Atração' : 'do Local'} *`} value={nome} onChange={setNome} placeholder={ehAtracao ? 'Praia da Enseada' : 'Bar do Zé'} />
        <Campo label="Cidade *" value={cidade} onChange={setCidade} placeholder="Bertioga" />
        <Campo label="Categoria" value={categoria} onChange={setCategoria} placeholder="Bar, restaurante, hotel..." />
        <Campo label="Endereço" value={endereco} onChange={setEndereco} placeholder="Rua tal, 123" />
        <Campo label="Contato" value={contato} onChange={setContato} placeholder="WhatsApp ou telefone" />
        <Campo label="Horário de funcionamento" value={horario} onChange={setHorario} placeholder="Ter a Dom, 18h-00h" />
        <Campo label="Site ou Instagram" value={link} onChange={setLink} placeholder="instagram.com/..." />
        <Campo label="Foto (link de uma imagem)" value={fotoUrl} onChange={setFotoUrl} placeholder="https://..." />

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
            Conte sobre o Local
          </label>
          <textarea
            value={descricao}
            onChange={e => setDescricao(e.target.value)}
            rows={4}
            placeholder="O que torna esse lugar especial?"
            className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base resize-none"
          />
        </div>

        {erro && <p className="text-red-500 text-sm">{erro}</p>}

        <button
          onClick={enviar}
          disabled={saving}
          className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
        >
          {saving ? 'Enviando…' : 'Cadastrar'}
        </button>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 flex flex-col items-center px-4 py-8 md:px-8">
        <div className="w-full max-w-md space-y-6">
          <a href="https://vaikeuvou.app" className="inline-block mb-1 mx-auto block w-fit">
            <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] w-auto" />
          </a>
          {children}
        </div>
      </div>
      <AppFooter />
    </div>
  )
}

function Campo({ label, value, onChange, placeholder }: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
      />
    </div>
  )
}
