'use client'

import { useState } from 'react'
import Image from 'next/image'
import AppFooter from '@/components/AppFooter'
import { ProfilePopover } from '@/components/AppHeaderNav'
import MiniEditor from '@/components/MiniEditor'
import HeaderImageCropUpload from '@/components/HeaderImageCropUpload'
import LocalVideo from '@/components/LocalVideo'
import { renderMiniMarkup } from '@/lib/miniMarkup'
import { parseVideoLocal } from '@/lib/video'

// Mesmo padrão de assistente do /criar (CriarClient): passos numerados,
// validação por passo, revisão com preview no fim. Promoção/voucher NÃO entra
// aqui — fica no painel do Local, pra cadastro ser curto e o comerciante não
// desistir no meio (ver vaikeuvou_voucher_spec.md).
const ETAPAS = ['Básico', 'Onde e quando', 'Foto e vídeo', 'Revisão']

type Props = {
  token: string
  usado: boolean
  nomeSugerido: string | null
  cidadeSugerida: string | null
  tipo: 'comercial' | 'atracao'
  userName: string | null
  userAvatar: string | null
  podeCriarPost?: boolean
  podeConvidarLocal?: boolean
}

type Form = {
  nome: string
  cidade: string
  categoria: string
  descricao: string
  endereco: string
  horario: string
  contato: string
  link: string
  video_url: string
}

function hostCidade(cidade: string) {
  return cidade.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-')
}

export default function ConviteClient({ token, usado, nomeSugerido, cidadeSugerida, tipo, userName, userAvatar, podeCriarPost, podeConvidarLocal }: Props) {
  const ehAtracao = tipo === 'atracao'
  const rotulo = ehAtracao ? 'Atração' : 'Local'
  const cidadeTravada = !!cidadeSugerida

  const [form, setForm] = useState<Form>({
    nome: nomeSugerido ?? '', cidade: cidadeSugerida ?? '', categoria: '', descricao: '',
    endereco: '', horario: '', contato: '', link: '', video_url: '',
  })
  const [etapa,  setEtapa]  = useState(1)
  const [saving, setSaving] = useState(false)
  const [erro,   setErro]   = useState('')
  const [criado, setCriado] = useState<{ slug: string; cidade: string } | null>(null)

  // Foto: o Local ainda não existe, então só guarda o recorte e mostra o
  // preview localmente — o upload de verdade acontece depois de cadastrar.
  const [fotoBlob,    setFotoBlob]    = useState<Blob | null>(null)
  const [fotoPreview, setFotoPreview] = useState('')

  function set(k: keyof Form, v: string) {
    setForm(f => ({ ...f, [k]: v }))
  }

  function validarEtapa(n: number): string | null {
    if (n === 1) {
      if (!form.nome.trim()) return `Preencha o nome ${ehAtracao ? 'da Atração' : 'do Local'}.`
      if (!form.cidade.trim()) return 'Preencha a cidade.'
    }
    if (n === 3 && form.video_url.trim() && !parseVideoLocal(form.video_url)) {
      return 'Link de vídeo não reconhecido — use um link do YouTube ou do Instagram.'
    }
    return null
  }

  function continuar() {
    const msg = validarEtapa(etapa)
    if (msg) { setErro(msg); return }
    setErro('')
    setEtapa(e => e + 1)
    window.scrollTo({ top: 0 })
  }

  function voltar() {
    setErro('')
    setEtapa(e => e - 1)
    window.scrollTo({ top: 0 })
  }

  async function cadastrar() {
    for (let n = 1; n < ETAPAS.length; n++) {
      const msg = validarEtapa(n)
      if (msg) { setErro(msg); setEtapa(n); return }
    }
    setSaving(true)
    setErro('')

    const res = await fetch('/api/locais', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, ...form }),
    })
    const json = await res.json().catch(() => null)

    if (!res.ok || !json) { setErro(json?.error ?? 'Erro ao cadastrar. Tente novamente.'); setSaving(false); return }

    if (fotoBlob) {
      const imgForm = new FormData()
      imgForm.append('local_id', json.id)
      imgForm.append('imagem', fotoBlob, 'capa.jpg')
      // Local já existe — se a foto falhar, ele fica sem capa (dá pra subir
      // depois pelo painel), mas o cadastro não se perde.
      await fetch('/api/locais/foto', { method: 'POST', body: imgForm }).catch(() => null)
    }

    setCriado({ slug: json.slug, cidade: json.cidade })
    setSaving(false)
  }

  const header = (titulo: string) => (
    <div className="flex flex-col md:flex-row md:items-center gap-x-2 gap-y-1 mb-8">
      <div className="flex items-center justify-between md:contents">
        <a href="https://vaikeuvou.app" className="flex-shrink-0">
          <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] md:h-[47px] w-auto -mt-[25px]" />
        </a>
        <div className="flex items-center gap-1 md:hidden">
          <ProfilePopover userName={userName} userAvatar={userAvatar} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
        </div>
      </div>
      <div className="flex items-center gap-x-2 flex-wrap md:flex-1">
        <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
        <span className="text-brand font-bold text-[25px] whitespace-nowrap">{titulo}</span>
      </div>
      <div className="hidden md:flex items-center gap-1 flex-shrink-0">
        <ProfilePopover userName={userName} userAvatar={userAvatar} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
      </div>
    </div>
  )

  const titulo = `Cadastrar ${ehAtracao ? 'Atração' : 'Local'}`

  if (usado) {
    return (
      <Shell>
        {header(titulo)}
        <div className="text-center space-y-3">
          <div className="text-4xl">⏳</div>
          <h1 className="text-xl font-bold">Esse convite já foi usado</h1>
          <p className="text-gray-500 text-sm">Fala com quem te mandou o link pra gerar um novo.</p>
        </div>
      </Shell>
    )
  }

  if (criado) {
    const urlLocal = `https://${hostCidade(criado.cidade)}.vaikeuvou.app/${criado.slug}`
    return (
      <Shell>
        {header(titulo)}
        <div className="text-center space-y-4">
          <div className="text-5xl">🎉</div>
          <h1 className="text-2xl font-bold">{rotulo} cadastrad{ehAtracao ? 'a' : 'o'}!</h1>
          <p className="text-gray-500 text-sm max-w-sm mx-auto">
            {form.nome} já está no ar. Agora você pode criar eventos vinculados a {ehAtracao ? 'ela' : 'ele'}{ehAtracao ? ' — tipo um passeio ou pacote' : ''}.
          </p>
          <a
            href={urlLocal}
            className="inline-block px-8 py-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-base uppercase tracking-wide transition-colors"
          >
            Ver {ehAtracao ? 'a Atração' : 'o Local'}
          </a>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      {header(titulo)}

      {/* Indicador de etapa */}
      <div className="flex items-center justify-center gap-2 mb-2">
        {ETAPAS.map((_, i) => {
          const n = i + 1
          return (
            <div key={n} className="flex items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  n === etapa ? 'bg-brand text-white' : n < etapa ? 'bg-brand/15 text-brand' : 'bg-gray-100 text-gray-400'
                }`}
              >
                {n < etapa ? '✓' : n}
              </div>
              {i < ETAPAS.length - 1 && <div className={`w-5 h-px ${n < etapa ? 'bg-brand/30' : 'bg-gray-200'}`} />}
            </div>
          )
        })}
      </div>
      <p className="text-center text-xs font-bold text-gray-400 uppercase tracking-wide mb-8">
        Passo {etapa} de {ETAPAS.length} — {ETAPAS[etapa - 1]}
      </p>

      <div className="space-y-5">

        {etapa === 1 && (
          <>
            <p className="text-gray-500 text-sm text-center -mt-4">
              {ehAtracao
                ? 'Você foi convidado a cuidar dessa atração no vaikeuvou — depois você cria passeios e pacotes vinculados a ela.'
                : 'Você foi convidado a colocar seu espaço no vaikeuvou.'}
            </p>
            <Campo label={`Nome ${ehAtracao ? 'da Atração' : 'do Local'} *`} value={form.nome} onChange={v => set('nome', v)} placeholder={ehAtracao ? 'Praia da Enseada' : 'Bar do Zé'} autoFocus />
            {cidadeTravada ? (
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Cidade</label>
                <p className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-500 text-base">{form.cidade}</p>
              </div>
            ) : (
              <Campo label="Cidade *" value={form.cidade} onChange={v => set('cidade', v)} placeholder="Bertioga" />
            )}
            <Campo label="Categoria" value={form.categoria} onChange={v => set('categoria', v)} placeholder={ehAtracao ? 'Praia, trilha, cachoeira...' : 'Bar, restaurante, hotel...'} />
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                Conte sobre {ehAtracao ? 'a Atração' : 'o Local'}
              </label>
              <MiniEditor
                value={form.descricao}
                onChange={v => set('descricao', v)}
                placeholder="O que torna esse lugar especial?"
                rows={4}
              />
            </div>
          </>
        )}

        {etapa === 2 && (
          <>
            <Campo label="Endereço" value={form.endereco} onChange={v => set('endereco', v)} placeholder="Rua tal, 123" />
            <Campo label="Horário de funcionamento" value={form.horario} onChange={v => set('horario', v)} placeholder="Ter a Dom, 18h-00h" />
            <Campo label="Contato" value={form.contato} onChange={v => set('contato', v)} placeholder="WhatsApp ou telefone" />
            <Campo label="Site ou Instagram" value={form.link} onChange={v => set('link', v)} placeholder="instagram.com/..." />
          </>
        )}

        {etapa === 3 && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Foto de capa</label>
              <div className="relative aspect-[2.4/1] rounded-2xl overflow-hidden bg-gradient-to-br from-gray-700 to-gray-900 mb-3">
                {fotoPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoPreview} alt="" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                  <p className="text-xl font-extrabold text-white truncate">{form.nome}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <HeaderImageCropUpload onCropped={(blob, url) => { setFotoBlob(blob); setFotoPreview(url) }} />
                {fotoPreview && (
                  <button
                    type="button"
                    onClick={() => { setFotoBlob(null); setFotoPreview('') }}
                    className="aspect-square rounded-lg border-2 border-dashed border-gray-200 text-[8px] font-bold text-gray-500 uppercase hover:border-gray-300"
                  >
                    Tirar foto
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Vídeo (opcional)</label>
              <input
                value={form.video_url}
                onChange={e => set('video_url', e.target.value)}
                placeholder="Link do YouTube (Shorts) ou do Instagram (reels)"
                type="url"
                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
              />
              <p className="text-[10px] text-gray-400 mt-1">YouTube toca direto na página do {rotulo.toLowerCase()}; Instagram vira um botão pra abrir lá.</p>
              {parseVideoLocal(form.video_url) && <div className="mt-3"><LocalVideo url={form.video_url} /></div>}
            </div>
          </>
        )}

        {etapa === 4 && (
          <>
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold text-center">Confira antes de cadastrar</p>
            <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
              <div className="relative aspect-[2.4/1] bg-gradient-to-br from-gray-700 to-gray-900">
                {fotoPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoPreview} alt="" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                  {form.categoria && (
                    <span className="absolute top-3 left-4 text-[10px] font-bold uppercase tracking-wide text-[#FFD9AE]">{form.categoria}</span>
                  )}
                  <p className="text-xl font-extrabold text-white">{form.nome}</p>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {form.descricao && (
                  <p className="text-sm text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMiniMarkup(form.descricao) }} />
                )}
                <LocalVideo url={form.video_url} />
                <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                  <Linha label="Cidade" valor={form.cidade} />
                  <Linha label="Endereço" valor={form.endereco} />
                  <Linha label="Horário" valor={form.horario} />
                  <Linha label="Contato" valor={form.contato} />
                  <Linha label="Site/Instagram" valor={form.link} />
                </div>
              </div>
            </div>
          </>
        )}

        {erro && <p className="text-red-500 text-sm">{erro}</p>}

        <div className="flex gap-3 pt-2">
          {etapa > 1 && (
            <button
              onClick={voltar}
              className="px-5 py-4 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm uppercase tracking-wide hover:bg-gray-50 transition-colors"
            >
              Voltar
            </button>
          )}
          {etapa < ETAPAS.length ? (
            <button
              onClick={continuar}
              className="flex-1 py-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-lg uppercase tracking-wide transition-colors"
            >
              Continuar
            </button>
          ) : (
            <button
              onClick={cadastrar}
              disabled={saving}
              className="flex-1 py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
            >
              {saving ? 'Cadastrando…' : 'Cadastrar'}
            </button>
          )}
        </div>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-8">
        {children}
      </div>
      <AppFooter />
    </div>
  )
}

function Campo({ label, value, onChange, placeholder, autoFocus }: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  autoFocus?: boolean
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
      />
    </div>
  )
}

function Linha({ label, valor }: { label: string; valor: string }) {
  if (!valor.trim()) return null
  return (
    <p><span className="text-[10px] font-bold uppercase tracking-wide text-gray-400 mr-2">{label}</span>{valor}</p>
  )
}
