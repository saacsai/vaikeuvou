// Convite em grupo + voucher — ver supabase_migration_grupos_voucher.sql e
// vaikeuvou_voucher_spec.md. Tudo que é logado mora em live.vaikeuvou.app: o
// cookie de sessão é preso ao host, não vale nos subdomínios de cidade.

import { type Promocao, DIAS_SEMANA, hojeSP, somarDias } from './promocao'

export const APP_URL = 'https://live.vaikeuvou.app'

export type GrupoVoucher = {
  id: string
  local_id: string
  promocao_id: string
  anfitriao_user_id: string
  dia: string
  token_convite: string
  codigo_voucher: string | null
  status: 'aberto' | 'completo' | 'cancelado'
  completo_em: string | null
  cancelado_em: string | null
  created_at: string
}

export function diaDaSemana(data: string): number {
  return new Date(`${data}T12:00:00Z`).getUTCDay()
}

/** Dias que o anfitrião pode escolher: de hoje (ou do início) até o fim da
 *  vigência, só nos dias da semana válidos. Limitado pra não virar uma lista
 *  de meses. */
export function diasDisponiveis(p: Pick<Promocao, 'inicio' | 'fim' | 'dias_semana'>, hoje = hojeSP(), max = 21): string[] {
  const dias: string[] = []
  let d = p.inicio > hoje ? p.inicio : hoje
  while (d <= p.fim && dias.length < max) {
    if (p.dias_semana.includes(diaDaSemana(d))) dias.push(d)
    d = somarDias(d, 1)
  }
  return dias
}

export function diaValido(p: Pick<Promocao, 'inicio' | 'fim' | 'dias_semana'>, dia: string, hoje = hojeSP()): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia >= hoje && dia >= p.inicio && dia <= p.fim && p.dias_semana.includes(diaDaSemana(dia))
}

/** "Sex 12/12" */
export function fmtDiaCurto(data: string): string {
  const [, m, d] = data.split('-')
  return `${DIAS_SEMANA[diaDaSemana(data)]} ${d}/${m}`
}

/** "hoje", "amanhã" ou "Sex 12/12" */
export function fmtDiaRelativo(data: string, hoje = hojeSP()): string {
  if (data === hoje) return 'hoje'
  if (data === somarDias(hoje, 1)) return 'amanhã'
  return fmtDiaCurto(data)
}

export function primeiroNome(nome: string | null | undefined): string {
  return (nome ?? '').trim().split(/\s+/)[0] || 'Alguém'
}

export function linkConvite(token: string): string {
  return `${APP_URL}/g/${token}`
}

export function linkVoucher(codigo: string): string {
  return `${APP_URL}/v/${codigo}`
}

/** Situação do voucher na validação: só vale no dia escolhido, até 23h59. */
export function situacaoVoucher(g: Pick<GrupoVoucher, 'status' | 'dia'>, hoje = hojeSP()): 'valido' | 'antes' | 'expirado' | 'invalido' {
  if (g.status !== 'completo') return 'invalido'
  if (g.dia === hoje) return 'valido'
  return g.dia > hoje ? 'antes' : 'expirado'
}

export function mensagemWhatsApp(opts: { dia: string; local: string; tamanho: number; desconto: number; token: string }): string {
  return `Bora ${fmtDiaRelativo(opts.dia).toLowerCase()} no ${opts.local}? Se a gente fechar ${opts.tamanho} pessoas, ganha ${opts.desconto}% de desconto. Confirma aqui: ${linkConvite(opts.token)}`
}
