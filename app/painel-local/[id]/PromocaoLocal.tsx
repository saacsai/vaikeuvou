'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  type Promocao, DIAS_SEMANA, hojeSP, somarDias, fmtDiasSemana, fmtDataCurta, fmtReais,
  statusVigencia, validarPromocao,
} from '@/lib/promocao'

type Props = {
  localId: string
  ativa: Promocao | null
  historico: Promocao[]
  atracao: boolean
}

type Form = {
  desconto_pct: string; regra: string; tamanho_grupo: string; consumacao_minima: string
  dias_semana: number[]; inicio: string; fim: string
}

function formDe(p: Promocao | null): Form {
  const hoje = hojeSP()
  if (!p) {
    return { desconto_pct: '', regra: '', tamanho_grupo: '4', consumacao_minima: '', dias_semana: [0, 1, 2, 3, 4, 5, 6], inicio: hoje, fim: somarDias(hoje, 30) }
  }
  return {
    desconto_pct: String(p.desconto_pct), regra: p.regra ?? '', tamanho_grupo: String(p.tamanho_grupo),
    consumacao_minima: p.consumacao_minima != null ? String(p.consumacao_minima).replace('.', ',') : '',
    dias_semana: p.dias_semana, inicio: p.inicio, fim: p.fim,
  }
}

const BADGE: Record<ReturnType<typeof statusVigencia>, { txt: string; cls: string }> = {
  vigente:  { txt: 'Valendo',  cls: 'bg-green-50 text-green-700' },
  agendada: { txt: 'Agendada', cls: 'bg-amber-50 text-amber-700' },
  vencida:  { txt: 'Vencida',  cls: 'bg-gray-100 text-gray-500' },
}

// 'nova' quando já existe uma ativa = substituir (a anterior é encerrada).
type Modo = 'ver' | 'nova' | 'editar'

export default function PromocaoLocal({ localId, ativa, historico, atracao }: Props) {
  const router = useRouter()
  const [modo, setModo] = useState<Modo>('ver')
  const [form, setForm] = useState<Form>(formDe(ativa))
  const [salvando, setSalvando] = useState(false)
  const [confirmandoEncerrar, setConfirmandoEncerrar] = useState(false)
  const [msg, setMsg] = useState('')

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setForm(f => ({ ...f, [k]: v }))
  }

  function toggleDia(d: number) {
    setForm(f => ({ ...f, dias_semana: f.dias_semana.includes(d) ? f.dias_semana.filter(x => x !== d) : [...f.dias_semana, d] }))
  }

  function abrir(m: Modo) {
    setForm(formDe(m === 'editar' ? ativa : null))
    setMsg('')
    setConfirmandoEncerrar(false)
    setModo(m)
  }

  async function salvar() {
    const v = validarPromocao(form)
    if (!v.ok) { setMsg(v.erro); return }
    setSalvando(true)
    setMsg('')
    const res = await fetch(`/api/locais/${localId}/promocao`, {
      method: modo === 'editar' ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(v.dados),
    })
    const json = await res.json().catch(() => null)
    setSalvando(false)
    if (!res.ok) { setMsg(json?.error ?? 'Erro ao salvar. Tente novamente.'); return }
    setModo('ver')
    router.refresh()
  }

  async function encerrar() {
    setSalvando(true)
    setMsg('')
    const res = await fetch(`/api/locais/${localId}/promocao`, { method: 'DELETE' })
    const json = await res.json().catch(() => null)
    setSalvando(false)
    setConfirmandoEncerrar(false)
    if (!res.ok) { setMsg(json?.error ?? 'Erro ao encerrar.'); return }
    router.refresh()
  }

  const inputCls = 'w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 outline-none focus:border-brand text-sm'
  const labelCls = 'block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide'
  const btnSec = 'px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 uppercase tracking-wide'

  const previa = validarPromocao(form)

  return (
    <div className="mb-12 space-y-3">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Promoção (desconto em grupo)</p>

      {modo === 'ver' && (
        ativa ? (
          <div className="max-w-xl bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
            <ResumoPromocao p={ativa} />
            {confirmandoEncerrar ? (
              <div className="bg-red-50 rounded-lg p-3 space-y-2">
                <p className="text-sm text-red-700">Encerrar a promoção? Ela sai do ar e ninguém mais consegue gerar voucher com ela.</p>
                <div className="flex gap-2">
                  <button onClick={encerrar} disabled={salvando} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wide">
                    {salvando ? 'Encerrando…' : 'Sim, encerrar'}
                  </button>
                  <button onClick={() => setConfirmandoEncerrar(false)} className={btnSec}>Cancelar</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => abrir('editar')} className={btnSec}>Editar</button>
                <button onClick={() => abrir('nova')} className={btnSec}>Trocar por outra</button>
                <button onClick={() => setConfirmandoEncerrar(true)} className="px-4 py-2 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50 uppercase tracking-wide">Encerrar</button>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-xl bg-gray-50 border border-gray-100 rounded-xl p-5 space-y-3">
            <p className="text-sm text-gray-600">
              Nenhuma promoção ativa. Com uma promoção, quem conhece {atracao ? 'a sua atração' : 'o seu local'} convida os amigos —
              e o grupo só ganha o desconto quando todo mundo confirma.
            </p>
            <button onClick={() => abrir('nova')} className="px-5 py-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm uppercase tracking-wide transition-colors">
              + Criar promoção
            </button>
          </div>
        )
      )}

      {modo !== 'ver' && (
        <div className="max-w-xl bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
              {modo === 'editar' ? 'Editar promoção' : ativa ? 'Nova promoção (substitui a atual)' : 'Nova promoção'}
            </p>
            <button onClick={() => setModo('ver')} className="text-xs font-bold text-brand hover:text-brand-dark uppercase tracking-wide">Fechar ✕</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Desconto (%) *</label>
              <input value={form.desconto_pct} onChange={e => set('desconto_pct', e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="20" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Tamanho do grupo *</label>
              <input value={form.tamanho_grupo} onChange={e => set('tamanho_grupo', e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="4" className={inputCls} />
              <p className="text-[10px] text-gray-400 mt-1">Contando quem convida.</p>
            </div>
          </div>

          <div>
            <label className={labelCls}>Regra (opcional)</label>
            <input value={form.regra} onChange={e => set('regra', e.target.value)} maxLength={300} placeholder="Na conta toda, exceto bebidas alcoólicas" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Consumação mínima por pessoa (opcional)</label>
            <input value={form.consumacao_minima} onChange={e => set('consumacao_minima', e.target.value.replace(/[^\d,.]/g, ''))} inputMode="decimal" placeholder="R$ 50,00" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Dias da semana *</label>
            <div className="flex flex-wrap gap-1.5">
              {DIAS_SEMANA.map((nome, d) => {
                const on = form.dias_semana.includes(d)
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDia(d)}
                    className={`w-12 py-2 rounded-lg text-xs font-semibold border transition-colors ${on ? 'bg-brand text-white border-brand' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}
                  >
                    {nome}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className={labelCls}>Vigência *</label>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={form.inicio} onChange={e => set('inicio', e.target.value)} className={inputCls} />
              <input type="date" value={form.fim} min={form.inicio} onChange={e => set('fim', e.target.value)} className={inputCls} />
            </div>
            <div className="flex gap-1.5 mt-2">
              {[7, 15, 30, 60].map(n => (
                <button key={n} type="button" onClick={() => form.inicio && set('fim', somarDias(form.inicio, n - 1))} className="px-2.5 py-1 rounded-md bg-gray-50 hover:bg-gray-100 text-[11px] font-semibold text-gray-500">
                  {n} dias
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-400 mt-1">Cada voucher vale só no dia que o grupo escolher, até 23h59.</p>
          </div>

          {previa.ok && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-2">Como vai aparecer</p>
              <ResumoPromocao p={{ ...previa.dados }} />
            </div>
          )}

          {msg && <p className="text-sm text-red-500">{msg}</p>}

          <button
            onClick={salvar}
            disabled={salvando}
            className="w-full py-4 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-bold text-lg uppercase tracking-wide transition-colors"
          >
            {salvando ? 'Salvando…' : modo === 'editar' ? 'Salvar' : 'Ativar promoção'}
          </button>
        </div>
      )}

      {modo === 'ver' && msg && <p className="text-sm text-red-500">{msg}</p>}

      {historico.length > 0 && modo === 'ver' && (
        <details className="max-w-xl">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">Promoções anteriores ({historico.length})</summary>
          <ul className="mt-2 space-y-1.5">
            {historico.map(p => (
              <li key={p.id} className="text-xs text-gray-500">
                {p.desconto_pct}% · grupo de {p.tamanho_grupo} · {fmtDataCurta(p.inicio)} a {fmtDataCurta(p.fim)}
                {p.encerrada_em && <span className="text-gray-400"> — encerrada em {fmtDataCurta(p.encerrada_em.slice(0, 10))}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function ResumoPromocao({ p }: { p: Pick<Promocao, 'desconto_pct' | 'regra' | 'tamanho_grupo' | 'consumacao_minima' | 'dias_semana' | 'inicio' | 'fim'> }) {
  const status = statusVigencia(p)
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-2xl font-extrabold text-brand">{p.desconto_pct}% off</p>
        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${BADGE[status].cls}`}>{BADGE[status].txt}</span>
      </div>
      {p.regra && <p className="text-sm text-gray-700">{p.regra}</p>}
      <ul className="text-sm text-gray-600 space-y-0.5">
        <li>👥 Grupo de {p.tamanho_grupo} pessoas</li>
        {p.consumacao_minima != null && <li>💰 Consumação mínima de {fmtReais(p.consumacao_minima)} por pessoa</li>}
        <li>📅 {fmtDiasSemana(p.dias_semana)}</li>
        <li>⏳ De {fmtDataCurta(p.inicio)} a {fmtDataCurta(p.fim)}</li>
      </ul>
    </div>
  )
}
