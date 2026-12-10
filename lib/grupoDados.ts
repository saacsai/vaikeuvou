import { getSupabaseAdmin } from './supabase'
import type { Promocao } from './promocao'
import type { GrupoVoucher } from './grupo'

export type MembroGrupo = { user_id: string; created_at: string; users: { name: string | null; avatar_url: string | null } | null }
export type LocalResumo = { id: string; nome: string; slug: string; cidade: string | null; foto_url: string | null; endereco: string | null; ativo: boolean }

/** Grupo + Local + promoção em que nasceu + membros (anfitrião primeiro). */
export async function carregarGrupo(filtro: { id?: string; token?: string; codigo?: string }) {
  const sb = getSupabaseAdmin()
  let q = sb.from('grupos_voucher').select('*')
  if (filtro.id) q = q.eq('id', filtro.id)
  else if (filtro.token) q = q.eq('token_convite', filtro.token)
  else if (filtro.codigo) q = q.eq('codigo_voucher', filtro.codigo.toUpperCase())
  else return null

  const { data: grupo } = await q.maybeSingle()
  if (!grupo) return null

  const [{ data: local }, { data: promo }, { data: membros }] = await Promise.all([
    sb.from('locals').select('id, nome, slug, cidade, foto_url, endereco, ativo').eq('id', grupo.local_id).single(),
    sb.from('promocoes_local').select('*').eq('id', grupo.promocao_id).single(),
    sb.from('grupo_voucher_membros').select('user_id, created_at, users(name, avatar_url)').eq('grupo_id', grupo.id).order('created_at'),
  ])
  if (!local || !promo) return null

  const g = grupo as GrupoVoucher
  const lista = ((membros ?? []) as unknown as MembroGrupo[])
    .sort((a, b) => (a.user_id === g.anfitriao_user_id ? -1 : b.user_id === g.anfitriao_user_id ? 1 : 0))

  return { grupo: g, local: local as LocalResumo, promo: promo as Promocao, membros: lista }
}
