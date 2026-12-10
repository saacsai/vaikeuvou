'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ProfilePopover } from '@/components/AppHeaderNav'
import AppFooter from '@/components/AppFooter'
import AccordionSection from '@/components/AccordionSection'
import MiniEditor from '@/components/MiniEditor'
import HeaderImageCropUpload from '@/components/HeaderImageCropUpload'
import LocalVideo from '@/components/LocalVideo'
import type { Local } from '@/lib/supabase'
import type { Promocao } from '@/lib/promocao'
import PromocaoLocal from './PromocaoLocal'
import { fmtDate } from '@/lib/slug'
import { urlLocal, hostCidade } from '@/lib/cidade'
import { parseVideoLocal } from '@/lib/video'
import { fmtDiaRelativo } from '@/lib/grupo'

type EventoLocal = { id: string; title: string; slug: string; event_date: string; edit_token: string | null; location: string | null }

type Props = {
  local: Local
  eventos: EventoLocal[]
  promocaoAtiva: Promocao | null
  promocoesAnteriores: Promocao[]
  vouchers: { total: number; proximos: { dia: string; fechados: number; abertos: number }[] }
  ehDono: boolean
  userName: string | null
  userAvatar: string | null
  podeCriarPost?: boolean
  podeConvidarLocal?: boolean
}

type Form = Pick<Local, 'nome' | 'categoria' | 'descricao' | 'endereco' | 'contato' | 'horario' | 'link' | 'video_url'>

function formDe(local: Local): Record<keyof Form, string> {
  return {
    nome: local.nome, categoria: local.categoria ?? '', descricao: local.descricao ?? '',
    endereco: local.endereco ?? '', contato: local.contato ?? '', horario: local.horario ?? '',
    link: local.link ?? '', video_url: local.video_url ?? '',
  }
}

export default function PainelLocalClient({ local, eventos, promocaoAtiva, promocoesAnteriores, vouchers, ehDono, userName, userAvatar, podeCriarPost, podeConvidarLocal }: Props) {
  const router = useRouter()
  const [editando, setEditando] = useState(false)
  const [secoesAbertas, setSecoesAbertas] = useState<string[]>(['basico'])
  const [form, setForm] = useState(formDe(local))
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')
  const [fotoUrl, setFotoUrl] = useState(local.foto_url ?? '')
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [copiado, setCopiado] = useState(false)

  const link = local.cidade ? urlLocal(local.cidade, local.slug) : ''
  const hoje = new Date().toISOString().slice(0, 10)
  const atracao = local.tipo === 'atracao'

  function set(k: keyof Form, v: string) {
    setForm(f => ({ ...f, [k]: v }))
  }

  function toggleSecao(s: string) {
    setSecoesAbertas(a => a.includes(s) ? a.filter(x => x !== s) : [...a, s])
  }

  function copiar(txt: string) {
    navigator.clipboard.writeText(txt)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  async function salvar() {
    if (!form.nome.trim()) { setMsg('O nome é obrigatório.'); return }
    if (form.video_url.trim() && !parseVideoLocal(form.video_url)) {
      setMsg('Link de vídeo não reconhecido — use um link do YouTube ou do Instagram.')
      return
    }
    setSalvando(true)
    setMsg('')
    const res = await fetch(`/api/locais/${local.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const json = await res.json().catch(() => null)
    setSalvando(false)
    if (!res.ok) { setMsg(json?.error ?? 'Erro ao salvar. Tente novamente.'); return }
    setMsg('Salvo!')
    setEditando(false)
    router.refresh()
  }

  // No painel o Local já existe — a foto sobe na hora, sem esperar o Salvar.
  async function onFotoRecortada(blob: Blob, previewUrl: string) {
    setFotoUrl(previewUrl)
    setEnviandoFoto(true)
    const imgForm = new FormData()
    imgForm.append('local_id', local.id)
    imgForm.append('imagem', blob, 'capa.jpg')
    const res = await fetch('/api/locais/foto', { method: 'POST', body: imgForm })
    const json = await res.json().catch(() => null)
    setEnviandoFoto(false)
    if (!res.ok || !json?.url) { setMsg(json?.error ?? 'Erro ao enviar a foto.'); setFotoUrl(local.foto_url ?? ''); return }
    setFotoUrl(json.url)
    router.refresh()
  }

  const inputCls = 'w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm'
  const labelCls = 'block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide'

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">

        <div className="flex flex-col md:flex-row md:items-center gap-x-2 gap-y-1 mb-8">
          <div className="flex items-center justify-between md:contents">
            <a href="https://vaikeuvou.app" className="flex-shrink-0">
              <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] md:h-[47px] w-auto -mt-[25px]" />
            </a>
            <div className="flex items-center gap-1 md:hidden">
              <ProfilePopover userName={userName} userAvatar={userAvatar} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
            </div>
          </div>
          <div className="flex items-center gap-x-2 flex-wrap md:flex-1 min-w-0">
            <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
            <a href="/meus-locais" className="text-gray-400 hover:text-gray-600 text-sm whitespace-nowrap">Meus locais</a>
            <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
            <span className="text-brand font-bold text-[25px] truncate">{local.nome}</span>
          </div>
          <div className="hidden md:flex items-center gap-1 flex-shrink-0">
            <ProfilePopover userName={userName} userAvatar={userAvatar} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
          </div>
        </div>

        {/* Status rápido — contadores + link */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm flex flex-col justify-center">
              <p className="text-2xl font-extrabold text-brand">{eventos.length}</p>
              <p className="text-gray-500 text-xs mt-1">Eventos</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm flex flex-col justify-center">
              <p className="text-2xl font-extrabold text-brand">{vouchers.total}</p>
              <p className="text-gray-500 text-xs mt-1">Vouchers</p>
              <p className="text-[10px] text-gray-400 mt-1">grupos que fecharam</p>
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm space-y-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Link {atracao ? 'da atração' : 'do local'}</p>
            {local.ativo && link ? (
              <div className="flex gap-2">
                <input readOnly value={link} className="flex-1 min-w-0 bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-500 font-mono outline-none" />
                <button
                  onClick={() => copiar(link)}
                  className="px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide"
                >
                  {copiado ? 'Copiado!' : 'Copiar'}
                </button>
                <a
                  href={link}
                  target="_blank"
                  className="px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                >
                  Ver
                </a>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">{atracao ? 'Essa atração está inativa' : 'Esse local está inativo'} — não aparece no site.</p>
            )}
          </div>
        </div>

        {msg && !editando && <p className={`text-sm mb-6 ${msg === 'Salvo!' ? 'text-green-600' : 'text-red-500'}`}>{msg}</p>}

        {!editando ? (
          <div className="flex flex-wrap gap-3 mb-12">
            <button
              onClick={() => { setForm(formDe(local)); setMsg(''); setEditando(true) }}
              className="px-5 py-3 rounded-xl border border-gray-200 hover:border-brand hover:bg-brand/5 text-gray-700 font-semibold text-sm uppercase tracking-wide transition-colors"
            >
              Editar {atracao ? 'atração' : 'local'}
            </button>
            {ehDono && local.ativo && local.cidade && (
              <a
                href={`https://${hostCidade(local.cidade)}.vaikeuvou.app/criar-evento?local=${local.id}`}
                className="px-5 py-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm uppercase tracking-wide transition-colors"
              >
                + Criar evento
              </a>
            )}
          </div>
        ) : (
          <div className="max-w-xl space-y-3 mb-12">
            <div className="flex items-center gap-3 mb-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Editar {atracao ? 'atração' : 'local'}</p>
              <button onClick={() => setEditando(false)} className="text-xs font-bold text-brand hover:text-brand-dark uppercase tracking-wide">
                Fechar ✕
              </button>
            </div>

            <AccordionSection titulo="Básico" aberta={secoesAbertas.includes('basico')} onToggle={() => toggleSecao('basico')}>
              <div>
                <label className={labelCls}>Nome *</label>
                <input value={form.nome} onChange={e => set('nome', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Cidade</label>
                <p className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-500 text-sm">{local.cidade}</p>
              </div>
              <div>
                <label className={labelCls}>Categoria</label>
                <input value={form.categoria} onChange={e => set('categoria', e.target.value)} placeholder="Bar, restaurante, hotel..." className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Sobre {atracao ? 'a atração' : 'o local'}</label>
                <MiniEditor value={form.descricao} onChange={v => set('descricao', v)} placeholder="O que torna esse lugar especial?" rows={4} />
              </div>
            </AccordionSection>

            <AccordionSection titulo="Onde e quando" aberta={secoesAbertas.includes('onde')} onToggle={() => toggleSecao('onde')}>
              <div>
                <label className={labelCls}>Endereço</label>
                <input value={form.endereco} onChange={e => set('endereco', e.target.value)} placeholder="Rua tal, 123" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Horário de funcionamento</label>
                <input value={form.horario} onChange={e => set('horario', e.target.value)} placeholder="Ter a Dom, 18h-00h" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Contato</label>
                <input value={form.contato} onChange={e => set('contato', e.target.value)} placeholder="WhatsApp ou telefone" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Site ou Instagram</label>
                <input value={form.link} onChange={e => set('link', e.target.value)} placeholder="instagram.com/..." className={inputCls} />
              </div>
            </AccordionSection>

            <AccordionSection titulo="Foto e vídeo" aberta={secoesAbertas.includes('midia')} onToggle={() => toggleSecao('midia')}>
              <div>
                <label className={labelCls}>Foto de capa</label>
                <div className="relative aspect-[2.4/1] rounded-2xl overflow-hidden bg-gradient-to-br from-gray-700 to-gray-900 mb-3">
                  {fotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={fotoUrl} alt="" className="w-full h-full object-cover" />
                  )}
                  {enviandoFoto && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs font-bold uppercase">Enviando…</div>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <HeaderImageCropUpload onCropped={onFotoRecortada} />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">A foto nova é salva na hora, sem precisar clicar em Salvar.</p>
              </div>
              <div>
                <label className={labelCls}>Vídeo (opcional)</label>
                <input
                  value={form.video_url}
                  onChange={e => set('video_url', e.target.value)}
                  placeholder="Link do YouTube (Shorts) ou do Instagram (reels)"
                  type="url"
                  className={inputCls}
                />
                {parseVideoLocal(form.video_url) && <div className="mt-3"><LocalVideo url={form.video_url} /></div>}
              </div>
            </AccordionSection>

            {msg && <p className={`text-sm ${msg === 'Salvo!' ? 'text-green-600' : 'text-red-500'}`}>{msg}</p>}

            <button
              onClick={salvar}
              disabled={salvando}
              className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
            >
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        )}

        {vouchers.proximos.length > 0 && (
          <div className="mb-10 space-y-3">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Grupos nos próximos dias</p>
            <div className="max-w-xl bg-white border border-gray-100 rounded-xl shadow-sm divide-y divide-gray-50">
              {vouchers.proximos.map(d => (
                <div key={d.dia} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-semibold text-gray-800 capitalize">{fmtDiaRelativo(d.dia)}</span>
                  <span className="text-gray-500">
                    <b className="text-brand">{d.fechados}</b> fechado{d.fechados === 1 ? '' : 's'}
                    {d.abertos > 0 && <> · {d.abertos} montando</>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <PromocaoLocal localId={local.id} ativa={promocaoAtiva} historico={promocoesAnteriores} atracao={atracao} />

        <div className="space-y-4">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Eventos {atracao ? 'nesta atração' : 'neste local'}</p>
          {eventos.length === 0 ? (
            <p className="text-gray-400 text-sm">Nenhum evento criado ainda.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {eventos.map(e => {
                const encerrado = e.event_date.slice(0, 10) < hoje
                return (
                  <div key={e.id} className={`bg-white border border-gray-100 rounded-xl p-4 shadow-sm ${encerrado ? 'opacity-70' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-gray-900 truncate">{e.title}</p>
                          {encerrado && (
                            <span className="flex-shrink-0 px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 text-[9px] font-bold uppercase tracking-wide">Encerrado</span>
                          )}
                        </div>
                        <p className="text-gray-500 text-xs mt-0.5">{fmtDate(e.event_date)}</p>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        {e.edit_token && (
                          <a href={`/dashboard/${e.edit_token}`} className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide text-center">
                            Painel
                          </a>
                        )}
                        <a href={`/e/${e.slug}`} target="_blank" className="px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center">
                          Ver evento
                        </a>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <AppFooter />
    </div>
  )
}
