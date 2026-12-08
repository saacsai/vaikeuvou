'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import DatePicker from '@/components/DatePicker'
import TimePicker from '@/components/TimePicker'
import { ProfilePopover } from '@/components/AppHeaderNav'
import AppFooter from '@/components/AppFooter'
import EventPreviewCard from '@/components/EventPreviewCard'
import BgSelector from '@/components/BgSelector'
import MiniEditor from '@/components/MiniEditor'
import AvatarCropUpload from '@/components/AvatarCropUpload'
import { DURACAO_OPCOES, type EventFormFields } from '@/lib/eventForm'

const PRIVACIDADE = [
  { value: 1,   label: 'Privado',          desc: 'Só você convida' },
  { value: 2,   label: 'Amigos de amigos', desc: 'Quem confirmar pode convidar' },
  { value: 999, label: 'Aberto',           desc: 'Viralização ilimitada' },
]

const ETAPAS = ['Básico', 'Preço', 'Vagas', 'Capa', 'Revisão']

type Form = EventFormFields

type LocalVinculado = { id: string; nome: string; cidade: string; endereco: string | null }

type Props = {
  userName: string | null
  userAvatar: string | null
  userBio: string | null
  userInstagram: string | null
  termsAccepted: boolean
  podeCriarPost?: boolean
  podeConvidarLocal?: boolean
  local?: LocalVinculado
}

export default function CriarClient({ userName, userAvatar, userBio, userInstagram, termsAccepted, podeCriarPost, podeConvidarLocal, local }: Props) {
  const router = useRouter()
  const [form, setForm] = useState<Form>({
    title: '', event_date: '', event_date_fim: '', event_time: '', duration_minutes: '',
    location: local?.endereco ?? '', description: '', descricao_evento: '', max_depth: 2,
    external_url: '', external_url_label: '', video_url: '',
    bg_image_url: '', cidade: local?.cidade ?? '',
    valor: '', descricao_pacote: '', programacao: '', max_parcelas: 3,
    produto_descricao: '', produto_vantagem: '',
    divulgar_blog: false,
    vagas_minimas: '', vagas_maximas: '', data_viabilizacao: '',
    organizador_nome: '', organizador_descricao: '', organizador_endereco: '',
    organizador_contato: '', organizador_horario: '', organizador_link: '',
  })
  const [multiDia, setMultiDia] = useState(false)
  const [tipoIngresso, setTipoIngresso] = useState<'gratis' | 'pago' | 'produto'>('gratis')
  const [saving, setSaving] = useState(false)
  const [erro,   setErro]   = useState('')
  const [etapa,  setEtapa]  = useState(1)

  // Assinatura do convite — só pergunta o que ainda não está no perfil,
  // pra não obrigar a pessoa a sair daqui e ir preencher /perfil antes
  // de criar o convite.
  const [avatarUrl,         setAvatarUrl]         = useState(userAvatar)
  const [profileName,       setProfileName]       = useState('')
  const [profileBio,        setProfileBio]        = useState('')
  const [profileInstagram,  setProfileInstagram]  = useState('')

  // Foto própria de cabeçalho: o convite ainda não existe, então o upload de
  // verdade só acontece depois de criar. Até lá, só guarda o recorte pronto
  // e mostra o preview localmente.
  const [pendingHeaderImage, setPendingHeaderImage] = useState<Blob | null>(null)

  // Aceite de Termos/Privacidade — só pergunta uma vez, na primeira criação.
  const [aceitouTermos, setAceitouTermos] = useState(false)

  function set(k: keyof Form, v: string | number | boolean) {
    setForm(p => ({ ...p, [k]: v }))
  }

  function onBgChange(v: string) {
    setPendingHeaderImage(null)
    set('bg_image_url', v)
  }

  function onHeaderImageCropped(blob: Blob, previewUrl: string) {
    setPendingHeaderImage(blob)
    set('bg_image_url', previewUrl)
  }

  // Validação é por etapa — cada "Continuar" só checa o que pertence àquela
  // etapa, pra não despejar erro de campo que a pessoa ainda nem viu.
  function validarEtapa(n: number): string | null {
    if (n === 1) {
      if (!form.title || !form.event_date || (multiDia ? !form.event_date_fim : !form.event_time)) {
        return multiDia ? 'Preencha o título, a data de início e a data de término.' : 'Preencha pelo menos o título, a data e o horário.'
      }
      if (multiDia && form.event_date_fim < form.event_date) {
        return 'A data de término precisa ser igual ou depois da data de início.'
      }
    }
    if (n === 3) {
      // Quórum (mín/máx de pessoas) é obrigatório — exceto quando o checkout é
      // externo, porque aí quem controla viabilização é o organizador, fora do
      // nosso alcance (decisão da sessão de brainstorming 2026-10-03).
      if (!form.external_url) {
        if (!form.vagas_minimas || !form.vagas_maximas || !form.data_viabilizacao) {
          return 'Preencha vagas mínimas, máximas e a data de viabilização do evento.'
        }
        if (Number(form.vagas_minimas) > Number(form.vagas_maximas)) {
          return 'O mínimo de vagas não pode ser maior que o máximo.'
        }
        if (form.data_viabilizacao >= form.event_date) {
          return 'A data de viabilização precisa ser antes da data do evento.'
        }
      }
      if (form.divulgar_blog && !form.organizador_nome.trim()) {
        return 'Preencha ao menos o nome do organizador pra divulgar no blog.'
      }
    }
    return null
  }

  function continuar() {
    const msg = validarEtapa(etapa)
    if (msg) { setErro(msg); return }
    setErro('')
    setEtapa(e => Math.min(e + 1, ETAPAS.length))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function voltar() {
    setErro('')
    setEtapa(e => Math.max(e - 1, 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function criar() {
    // Revalida tudo na etapa final, não só a etapa 5 — garante que nada
    // escapou (ex: pessoa editou um campo de uma etapa anterior usando o
    // histórico do navegador).
    for (let n = 1; n <= ETAPAS.length; n++) {
      const msg = validarEtapa(n)
      if (msg) { setErro(msg); setEtapa(n); return }
    }

    if (!termsAccepted && !aceitouTermos) {
      setErro('Você precisa concordar com os Termos de Uso e a Política de Privacidade.')
      return
    }

    setSaving(true)
    setErro('')

    // Salva no perfil só os campos que a pessoa preencheu aqui (os que
    // já existiam não são pedidos de novo, então nunca são reenviados).
    const profileUpdates: Record<string, string | boolean> = {}
    if (!userName && profileName.trim()) profileUpdates.name = profileName.trim()
    if (!userBio && profileBio.trim()) profileUpdates.bio = profileBio.trim()
    if (!userInstagram && profileInstagram.trim()) profileUpdates.instagram = profileInstagram.trim()
    if (!termsAccepted && aceitouTermos) profileUpdates.accept_terms = true
    if (Object.keys(profileUpdates).length > 0) {
      await fetch('/api/perfil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileUpdates),
      })
    }

    const event_date = `${form.event_date}T${multiDia ? '00:00' : form.event_time}:00-03:00`

    // O convite nasce sem foto própria (blob: URL não faz sentido gravar) —
    // ela é enviada logo em seguida, já com o edit_token em mãos.
    const res = await fetch('/api/eventos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form, event_date,
        event_date_fim: multiDia ? form.event_date_fim : '',
        bg_image_url: pendingHeaderImage ? '' : form.bg_image_url,
        local_id: local?.id,
      }),
    })
    const json = await res.json()

    if (!res.ok) { setErro(json.error ?? 'Erro ao criar evento.'); setSaving(false); return }

    if (pendingHeaderImage) {
      const imgForm = new FormData()
      imgForm.append('edit_token', json.edit_token)
      imgForm.append('imagem', pendingHeaderImage, 'header.jpg')
      // Convite já existe — se falhar aqui, fica sem a foto, mas nada se
      // perde, dá pra subir depois no painel.
      await fetch('/api/eventos/imagem-cabecalho', { method: 'POST', body: imgForm })
    }

    router.push(`/dashboard/${json.edit_token}?novo=1`)
  }

  const previewName      = userName ?? (profileName || null)
  const previewBio       = userBio ?? (profileBio || null)
  const previewInstagram = userInstagram ?? (profileInstagram || null)
  const initials          = (previewName ?? 'Você').slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-8">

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
            <a href="/meus-convites" className="text-gray-400 hover:text-gray-600 text-sm whitespace-nowrap">Meus eventos</a>
            <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
            <span className="text-brand font-bold text-[25px] whitespace-nowrap">
              {local ? `Criar evento · ${local.nome}` : 'Criar evento'}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1 flex-shrink-0">
            <ProfilePopover userName={userName} userAvatar={userAvatar} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
          </div>
        </div>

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
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Nome do evento *</label>
                <input
                  value={form.title}
                  onChange={e => set('title', e.target.value)}
                  placeholder="Ex: Churrasco de Sábado"
                  autoFocus
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">{multiDia ? 'Data de início *' : 'Data *'}</label>
                  <DatePicker value={form.event_date} onChange={v => set('event_date', v)} />
                </div>
                {multiDia ? (
                  <div className="min-w-0">
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Data de término *</label>
                    <DatePicker value={form.event_date_fim} onChange={v => set('event_date_fim', v)} />
                  </div>
                ) : (
                  <div className="min-w-0">
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Horário *</label>
                    <TimePicker value={form.event_time} onChange={v => set('event_time', v)} />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-500 -mt-2">
                <input
                  type="checkbox"
                  checked={multiDia}
                  onChange={e => {
                    const v = e.target.checked
                    setMultiDia(v)
                    if (!v) set('event_date_fim', '')
                  }}
                  className="rounded border-gray-300 text-brand focus:ring-brand"
                />
                Evento com mais de um dia (pacote/viagem)
              </label>

              {!multiDia && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Duração</label>
                  <select
                    value={form.duration_minutes}
                    onChange={e => set('duration_minutes', e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 outline-none focus:border-brand text-sm"
                  >
                    <option value="">Não informar</option>
                    {DURACAO_OPCOES.map((o, i) => (
                      <option key={i} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Local</label>
                <input
                  value={form.location}
                  onChange={e => set('location', e.target.value)}
                  placeholder="Endereço ou nome do lugar"
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                />
              </div>

              {!local && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Cidade (opcional)</label>
                  <input
                    value={form.cidade}
                    onChange={e => set('cidade', e.target.value)}
                    placeholder="Só pra eventos ligados a um QG/destino turístico"
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Descrição do evento</label>
                <MiniEditor
                  value={form.descricao_evento}
                  onChange={v => set('descricao_evento', v)}
                  placeholder="O que é, o que esperar, programação — o que os convidados precisam saber."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Quem pode convidar?</label>
                <div className="grid grid-cols-3 gap-2">
                  {PRIVACIDADE.map(p => (
                    <button
                      key={p.value}
                      onClick={() => set('max_depth', p.value)}
                      className={`rounded-xl p-3 text-left border transition-colors ${
                        form.max_depth === p.value
                          ? 'border-brand bg-brand/5'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-gray-900">{p.label}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{p.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {etapa === 2 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Tipo de ingresso</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 'gratis' as const,  label: 'Grátis',             desc: 'Só confirmar presença' },
                    { value: 'pago' as const,    label: 'Pago',               desc: 'Rateio/ticket em R$' },
                    { value: 'produto' as const, label: 'Pago com produtos',  desc: 'Troca por vantagem' },
                  ]).map(t => (
                    <button
                      key={t.value}
                      onClick={() => {
                        setTipoIngresso(t.value)
                        // Mutuamente exclusivo — troca de tipo limpa os campos do outro,
                        // pra nunca mandar valor + produto_descricao juntos sem querer.
                        if (t.value !== 'pago') set('valor', '')
                        if (t.value !== 'produto') { set('produto_descricao', ''); set('produto_vantagem', '') }
                      }}
                      className={`rounded-xl p-3 text-left border transition-colors ${
                        tipoIngresso === t.value ? 'border-brand bg-brand/5' : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-gray-900">{t.label}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {tipoIngresso === 'pago' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Valor por pessoa</label>
                    <input
                      value={form.valor}
                      onChange={e => set('valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="0,00"
                      type="number" min={0} step="0.01"
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                    />
                    <p className="text-[10px] text-gray-400 mt-0.5">Com valor definido, confirmar presença (BORA) exige pagamento — é rateio ou ticket, não só RSVP.</p>
                  </div>

                  {!!form.valor && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Parcelamento em até</label>
                        <input
                          value={form.max_parcelas}
                          onChange={e => set('max_parcelas', Number(e.target.value))}
                          type="number" min={1} max={12} step="1"
                          className="w-32 bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 outline-none focus:border-brand text-sm"
                        />
                        <p className="text-[10px] text-gray-400 mt-0.5">Padrão 3x — usado no destaque de preço no evento.</p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">O que está incluso (opcional)</label>
                        <MiniEditor
                          value={form.descricao_pacote}
                          onChange={v => set('descricao_pacote', v)}
                          placeholder="Ex: churrasco completo + bebida, ida e volta de barco, welcome drink..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Programação detalhada (opcional)</label>
                        <MiniEditor
                          value={form.programacao}
                          onChange={v => set('programacao', v)}
                          placeholder="Ex: 9h chegada, 10h saída do barco, 13h almoço, 17h volta..."
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {tipoIngresso === 'produto' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">O que aceita como ingresso</label>
                    <input
                      value={form.produto_descricao}
                      onChange={e => set('produto_descricao', e.target.value)}
                      placeholder="Ex: 10 latinhas de alumínio ou 10 garrafas PET"
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Vantagem oferecida</label>
                    <input
                      value={form.produto_vantagem}
                      onChange={e => set('produto_vantagem', e.target.value)}
                      placeholder="Ex: Fila preferencial, muda de árvore de brinde, 10% de desconto..."
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                    />
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      Confirmar presença (BORA) continua normal — isso aparece como uma opção extra, não trava a entrada. Você confirma quem trouxe de verdade na lista de convidados, no dia.
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          {etapa === 3 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Link externo</label>
                <input
                  value={form.external_url}
                  onChange={e => set('external_url', e.target.value)}
                  placeholder="https://...(ingresso, mais informações, etc...)"
                  type="url"
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                />
              </div>

              {form.external_url && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Texto do botão</label>
                  <input
                    value={form.external_url_label}
                    onChange={e => set('external_url_label', e.target.value)}
                    placeholder="Ex: Comprar ingresso 🎟️"
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                  />
                </div>
              )}

              {/* Quórum — obrigatório pra viabilização, exceto checkout externo
                  (aí quem controla isso é o organizador, fora do vaikeuvou). */}
              {form.external_url ? (
                <p className="text-[11px] text-gray-400 bg-gray-50 rounded-xl px-4 py-3">
                  Com link externo, vagas mínimas/máximas e a decisão de viabilizar o evento ficam
                  por conta do seu próprio sistema de checkout.
                </p>
              ) : (
                <div className="space-y-3 bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-bold text-gray-700">Quórum do evento *</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Vagas mínimas</label>
                      <input
                        value={form.vagas_minimas}
                        onChange={e => set('vagas_minimas', e.target.value ? Number(e.target.value) : '')}
                        placeholder="Ex: 10"
                        type="number" min={1} step="1"
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Vagas máximas</label>
                      <input
                        value={form.vagas_maximas}
                        onChange={e => set('vagas_maximas', e.target.value ? Number(e.target.value) : '')}
                        placeholder="Ex: 30"
                        type="number" min={1} step="1"
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Data limite pra decidir se o evento vai acontecer</label>
                    <DatePicker value={form.data_viabilizacao} onChange={v => set('data_viabilizacao', v)} />
                    <p className="text-[10px] text-gray-400 mt-1">
                      Precisa ser antes da data do evento. Até lá, você decide se bateu gente
                      suficiente pra valer a pena — o botão de confirmar fica liberado assim que
                      atingir o mínimo, não precisa esperar essa data se já bateu antes.
                    </p>
                  </div>
                </div>
              )}

              {form.max_depth === 999 && (
                <label className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.divulgar_blog}
                    onChange={e => set('divulgar_blog', e.target.checked)}
                    className="mt-0.5 w-4 h-4 flex-shrink-0 accent-brand"
                  />
                  <span className="text-xs text-gray-600">
                    <strong className="text-gray-900">Autorizo divulgar esse evento no blog vaikeuvou.</strong>
                    {' '}Vira matéria no blog (tag #VamoAí?) — a equipe vaikeuvou revisa antes de publicar.
                  </span>
                </label>
              )}
              {form.max_depth === 999 && form.divulgar_blog && (
                <div className="space-y-3 bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-bold text-gray-700">Quem está organizando? *</p>
                  <p className="text-[10px] text-gray-400">
                    O post do blog credita quem organiza o evento — preenche uma vez aqui.
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Nome do organizador/empresa</label>
                    <input
                      value={form.organizador_nome}
                      onChange={e => set('organizador_nome', e.target.value)}
                      placeholder="Ex: O Cheiro da Terra Caiçara"
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Sobre o organizador</label>
                    <textarea
                      value={form.organizador_descricao}
                      onChange={e => set('organizador_descricao', e.target.value)}
                      placeholder="Quem é, o que faz, desde quando..."
                      rows={2}
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Endereço/base</label>
                      <input
                        value={form.organizador_endereco}
                        onChange={e => set('organizador_endereco', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Contato/WhatsApp</label>
                      <input
                        value={form.organizador_contato}
                        onChange={e => set('organizador_contato', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Horário de funcionamento</label>
                      <input
                        value={form.organizador_horario}
                        onChange={e => set('organizador_horario', e.target.value)}
                        placeholder="Ex: quarta a domingo, 9h às 16h"
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Site</label>
                      <input
                        value={form.organizador_link}
                        onChange={e => set('organizador_link', e.target.value)}
                        type="url"
                        className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {etapa === 4 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Imagem de cabeçalho</label>
                <BgSelector value={form.bg_image_url} onChange={onBgChange} title={form.title} onCropped={onHeaderImageCropped} hasAvatar={!!userAvatar} />
              </div>

              {!avatarUrl && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Sua foto</label>
                  <AvatarCropUpload
                    avatar={avatarUrl}
                    onUploaded={setAvatarUrl}
                    fallbackInitials={initials}
                  />
                  <p className="text-[10px] text-gray-400 mt-1 text-center">Aparece na assinatura do seu evento — sem ela fica sem graça.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Comentários</label>
                <MiniEditor
                  value={form.description}
                  onChange={v => set('description', v)}
                  placeholder="Personalize a mensagem com um convite especial para quem está recebendo."
                />
              </div>

              {!userName && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Como quer ser chamado?</label>
                  <input
                    value={profileName}
                    onChange={e => setProfileName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-base"
                  />
                </div>
              )}

              {!userBio && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Bio</label>
                  <textarea
                    value={profileBio}
                    onChange={e => setProfileBio(e.target.value.slice(0, 140))}
                    placeholder="Você pode usar a mesma do Instagram"
                    rows={2}
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm resize-none"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Aparece na assinatura do seu evento.</p>
                </div>
              )}

              {!userInstagram && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Instagram</label>
                  <div className="flex items-center bg-white border border-gray-300 rounded-xl px-4 focus-within:border-brand">
                    <span className="text-gray-400 text-sm">@</span>
                    <input
                      value={profileInstagram}
                      onChange={e => setProfileInstagram(e.target.value)}
                      placeholder="seu.instagram"
                      className="w-full bg-transparent py-3 pl-1 text-gray-900 placeholder-gray-400 outline-none text-sm"
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Também aparece na assinatura do seu evento.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Vídeo do evento
                </label>
                <input
                  value={form.video_url}
                  onChange={e => set('video_url', e.target.value)}
                  placeholder="Cole o link do vídeo do YouTube/Vimeo"
                  type="url"
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm"
                />
                <p className="text-[10px] text-gray-400 mt-1">Aparece abaixo do botão BORA na página do evento</p>
              </div>
            </>
          )}

          {etapa === 5 && (
            <>
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold text-center">Confira antes de criar</p>
              <EventPreviewCard form={form} userName={previewName} userAvatar={avatarUrl} userBio={previewBio} userInstagram={previewInstagram} />

              {!termsAccepted && (
                <label className="flex items-start gap-1.5 text-xs text-gray-500 leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitouTermos}
                    onChange={e => setAceitouTermos(e.target.checked)}
                    className="mt-0.5 w-4 h-4 flex-shrink-0 accent-brand"
                  />
                  <span>
                    Li e concordo com os{' '}
                    <a href="https://vaikeuvou.app/termos-de-uso/" target="_blank" rel="noopener noreferrer" className="text-brand font-semibold hover:underline">Termos de Uso</a>
                    {' '}e a{' '}
                    <a href="https://vaikeuvou.app/politica-de-privacidade/" target="_blank" rel="noopener noreferrer" className="text-brand font-semibold hover:underline">Política de Privacidade</a>
                  </span>
                </label>
              )}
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
                onClick={criar}
                disabled={saving}
                className="flex-1 py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
              >
                {saving ? 'Criando…' : 'Criar evento'}
              </button>
            )}
          </div>
        </div>
      </div>

      <AppFooter />
    </div>
  )
}
