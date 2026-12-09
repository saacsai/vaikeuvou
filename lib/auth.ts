import { cookies } from 'next/headers'
import { getSupabaseAdmin } from './supabase'

const SESSION_COOKIE = 'vkv_session'
const SLIDING_MS     = 72 * 60 * 60 * 1000 // 72h

export async function getSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null

  const sb = getSupabaseAdmin()
  const { data: session } = await sb
    .from('sessions')
    .select('*, users(*)')
    .eq('token', token)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (!session) return null

  // Sliding expiry: renew on every access
  await sb
    .from('sessions')
    .update({ expires_at: new Date(Date.now() + SLIDING_MS).toISOString() })
    .eq('token', token)

  return session as { id: string; token: string; user_id: string; users: { id: string; phone: string; name: string | null; email: string | null; avatar_url: string | null; bio: string | null; vibe: string | null; instagram: string | null; credits: number; terms_accepted_at: string | null; mp_access_token: string | null; mp_refresh_token: string | null; mp_user_id: string | null; comissao_percentual: number | null; pode_criar_post: boolean; role: Role } }
}

export function isAdminPhone(phone: string | null | undefined): boolean {
  return !!phone && phone === process.env.ADMIN_PHONE
}

type PautasUser = { phone?: string | null; pode_criar_post?: boolean | null } | null | undefined

// Admin sempre pode; além dele, quem tem `pode_criar_post` habilitado em
// /admin/usuarios (toggle do admin) ou está na lista fixa EDITOR_PHONES
// (fallback antigo, ex: Sandro, antes do toggle existir) — não dá acesso ao
// resto do /admin (Usuários/Eventos), só a /admin/pautas, e só enxerga as
// próprias.
export function canAccessPautas(user: PautasUser): boolean {
  if (!user) return false
  if (isAdminPhone(user.phone)) return true
  if (user.pode_criar_post) return true
  const editores = (process.env.EDITOR_PHONES ?? '').split(',').map(p => p.trim()).filter(Boolean)
  return !!user.phone && editores.includes(user.phone)
}

export type Role = 'superadmin' | 'curador' | 'vendedor' | 'responsavel_local' | 'comum'

type RoleUser = { phone?: string | null; role?: Role | null } | null | undefined

// Criar Local nunca é autosserviço — só nasce por convite de quem pode
// convidar (curador, vendedor, ou o admin direto). Ver
// vaikeuvou_pivot_b2b2c_curadoria.md.
export function canInviteLocal(user: RoleUser): boolean {
  if (!user) return false
  if (isAdminPhone(user.phone)) return true
  return user.role === 'curador' || user.role === 'vendedor' || user.role === 'superadmin'
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  // Adiciona 55 se não tiver código do país
  if (digits.startsWith('55') && digits.length >= 12) return digits
  return '55' + digits
}

type ProviderColumn = 'google_id' | 'facebook_id' | 'tiktok_id'

// Acha (por id do provedor, depois por email) ou cria o usuário a partir dos
// dados devolvidos por um login OAuth (Google/Facebook/TikTok) — usado pelos
// 3 callbacks, pra não duplicar essa lógica em cada um.
export async function acharOuCriarUsuarioOAuth(params: {
  coluna: ProviderColumn
  providerId: string
  email?: string | null
  name?: string | null
  avatarUrl?: string | null
}): Promise<string> {
  const { coluna, providerId, email, name, avatarUrl } = params
  const sb = getSupabaseAdmin()

  const { data: byProvider } = await sb.from('users').select('id').eq(coluna, providerId).maybeSingle()
  if (byProvider) return byProvider.id

  if (email) {
    const { data: byEmail } = await sb.from('users').select('id').eq('email', email).maybeSingle()
    if (byEmail) {
      await sb.from('users').update({ [coluna]: providerId }).eq('id', byEmail.id)
      return byEmail.id
    }
  }

  const { data: newUser, error } = await sb
    .from('users')
    .insert({ [coluna]: providerId, email: email ?? null, name: name ?? null, avatar_url: avatarUrl ?? null })
    .select('id')
    .single()
  if (error || !newUser) throw new Error(`Erro ao criar usuário via OAuth (${coluna}): ${error?.message}`)

  return newUser.id
}

// Preenche nome/foto só se a pessoa ainda não tiver preenchido nada manual
// no perfil — não sobrescreve o que ela já tem.
export async function atualizarPerfilSeVazio(userId: string, name?: string | null, avatarUrl?: string | null) {
  const sb = getSupabaseAdmin()
  const { data: atual } = await sb.from('users').select('name, avatar_url').eq('id', userId).single()
  const patch: Record<string, string> = {}
  if (!atual?.name && name) patch.name = name
  if (!atual?.avatar_url && avatarUrl) patch.avatar_url = avatarUrl
  if (Object.keys(patch).length > 0) await sb.from('users').update(patch).eq('id', userId)
}

// Cria a sessão e devolve o cookie já pronto pra anexar numa resposta —
// usado tanto pelo login OTP quanto pelos callbacks de OAuth (Google/
// Facebook/TikTok), pra não duplicar a lógica de sessão em cada um.
export async function criarSessionCookie(userId: string) {
  const sb = getSupabaseAdmin()
  const expiresAt = new Date(Date.now() + SLIDING_MS).toISOString()
  const { data: session } = await sb
    .from('sessions')
    .insert({ user_id: userId, expires_at: expiresAt })
    .select('token')
    .single()

  return {
    name: SESSION_COOKIE,
    value: session!.token,
    options: {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge:   SLIDING_MS / 1000,
      path:     '/',
    },
  }
}

type LocalDono = { dono_user_id: string; curador_user_id: string | null }

// Quem administra um Local: o dono, o curador responsável por ele (poder de
// edição em cascata — ver vaikeuvou_pivot_b2b2c_curadoria.md) ou o admin.
export function canManageLocal(user: (RoleUser & { id?: string }) | null | undefined, local: LocalDono): boolean {
  if (!user?.id) return false
  if (isAdminPhone(user.phone) || user.role === 'superadmin') return true
  return user.id === local.dono_user_id || user.id === local.curador_user_id
}
