// Promoção do Local (desconto em grupo) — ver supabase_migration_promocoes_local.sql
// e vaikeuvou_voucher_spec.md.

export type Promocao = {
  id: string
  local_id: string
  desconto_pct: number
  regra: string | null
  tamanho_grupo: number
  consumacao_minima: number | null
  dias_semana: number[]
  inicio: string
  fim: string
  ativa: boolean
  criado_por: string | null
  created_at: string
  encerrada_em: string | null
}

export const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/** Data de hoje (YYYY-MM-DD) no fuso de São Paulo — vigência e voucher são
 *  contados no dia local, não em UTC (às 22h daqui já é amanhã em UTC). */
export function hojeSP(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** "Seg a Sex", "Todos os dias", "Sex a Dom", "Ter e Qui"… Lista a partir de
 *  segunda — fim de semana lê "Sex a Dom", não "Dom, Sex e Sáb". */
export function fmtDiasSemana(dias: number[]): string {
  const ordem = (d: number) => (d + 6) % 7
  const s = [...new Set(dias)].sort((a, b) => ordem(a) - ordem(b))
  if (s.length === 7) return 'Todos os dias'
  if (s.length >= 3 && ordem(s[s.length - 1]) - ordem(s[0]) === s.length - 1) {
    return `${DIAS_SEMANA[s[0]]} a ${DIAS_SEMANA[s[s.length - 1]]}`
  }
  const nomes = s.map(d => DIAS_SEMANA[d])
  return nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

export function fmtDataCurta(data: string): string {
  const [a, m, d] = data.split('-')
  return `${d}/${m}/${a}`
}

export function fmtReais(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Status da promoção ativa em relação a hoje. */
export function statusVigencia(p: Pick<Promocao, 'inicio' | 'fim'>, hoje = hojeSP()): 'agendada' | 'vigente' | 'vencida' {
  if (hoje < p.inicio) return 'agendada'
  if (hoje > p.fim) return 'vencida'
  return 'vigente'
}

type Entrada = Record<string, unknown>
type Valida = { ok: true; dados: Omit<Promocao, 'id' | 'local_id' | 'ativa' | 'criado_por' | 'created_at' | 'encerrada_em'> } | { ok: false; erro: string }

/** Valida o corpo vindo do Painel. Mesma regra no cliente e na API. */
export function validarPromocao(b: Entrada): Valida {
  const desconto = Number(b.desconto_pct)
  if (!Number.isInteger(desconto) || desconto < 1 || desconto > 100) return { ok: false, erro: 'Desconto deve ser um número inteiro de 1 a 100%.' }

  const grupo = Number(b.tamanho_grupo)
  if (!Number.isInteger(grupo) || grupo < 2 || grupo > 50) return { ok: false, erro: 'O grupo precisa ter de 2 a 50 pessoas (contando quem convida).' }

  let consumacao: number | null = null
  if (b.consumacao_minima !== null && b.consumacao_minima !== undefined && String(b.consumacao_minima).trim() !== '') {
    consumacao = Number(String(b.consumacao_minima).replace(',', '.'))
    if (!Number.isFinite(consumacao) || consumacao <= 0) return { ok: false, erro: 'Consumação mínima inválida.' }
    consumacao = Math.round(consumacao * 100) / 100
  }

  const dias = Array.isArray(b.dias_semana) ? [...new Set(b.dias_semana.map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b) : []
  if (!dias.length) return { ok: false, erro: 'Escolha pelo menos um dia da semana.' }

  const re = /^\d{4}-\d{2}-\d{2}$/
  const inicio = String(b.inicio ?? '')
  const fim = String(b.fim ?? '')
  if (!re.test(inicio) || !re.test(fim)) return { ok: false, erro: 'Informe o início e o fim da vigência.' }
  if (fim < inicio) return { ok: false, erro: 'O fim da vigência não pode ser antes do início.' }

  const regra = typeof b.regra === 'string' && b.regra.trim() ? b.regra.trim().slice(0, 300) : null

  return { ok: true, dados: { desconto_pct: desconto, regra, tamanho_grupo: grupo, consumacao_minima: consumacao, dias_semana: dias, inicio, fim } }
}
