import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getSupabaseAdmin } from '@/lib/supabase'
import { criarSessionCookie } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const base = req.nextUrl.origin
  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')

  const store = await cookies()
  const expectedState = store.get('vkv_oauth_state')?.value
  const next = store.get('vkv_oauth_next')?.value || '/meus-convites'

  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }

  // Precisa ser idêntico ao redirect_uri usado em /api/auth/google
  const redirectUri = `${base}/api/auth/callback/google`

  // Troca o code pelo access_token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id:     process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      code,
      redirect_uri:  redirectUri,
      grant_type:    'authorization_code',
    }),
  })
  if (!tokenRes.ok) {
    console.error('Erro ao trocar code por token Google:', await tokenRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const { access_token } = await tokenRes.json()

  // Busca os dados básicos da pessoa
  const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  if (!infoRes.ok) {
    console.error('Erro ao buscar userinfo Google:', await infoRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const info: { sub: string; email?: string; name?: string; picture?: string } = await infoRes.json()

  const sb = getSupabaseAdmin()

  // Procura primeiro por google_id (login recorrente), depois por email
  // (pessoa que já tinha conta — ex: criada por telefone, ou por outro
  // provedor OAuth — e está logando com o Google pela primeira vez).
  let userId: string | null = null

  const { data: byGoogleId } = await sb.from('users').select('id').eq('google_id', info.sub).maybeSingle()
  if (byGoogleId) {
    userId = byGoogleId.id
  } else if (info.email) {
    const { data: byEmail } = await sb.from('users').select('id').eq('email', info.email).maybeSingle()
    if (byEmail) {
      userId = byEmail.id
      await sb.from('users').update({ google_id: info.sub }).eq('id', userId)
    }
  }

  if (!userId) {
    const { data: newUser, error } = await sb
      .from('users')
      .insert({ google_id: info.sub, email: info.email ?? null, name: info.name ?? null, avatar_url: info.picture ?? null })
      .select('id')
      .single()
    if (error || !newUser) {
      console.error('Erro ao criar usuário via Google:', error)
      return NextResponse.redirect(`${base}/login?erro=oauth`)
    }
    userId = newUser.id
  } else {
    // Mantém nome/foto atualizados a cada login, sem sobrescrever se a
    // pessoa já tiver preenchido algo diferente manualmente no perfil.
    const { data: atual } = await sb.from('users').select('name, avatar_url').eq('id', userId).single()
    const patch: Record<string, string> = {}
    if (!atual?.name && info.name) patch.name = info.name
    if (!atual?.avatar_url && info.picture) patch.avatar_url = info.picture
    if (Object.keys(patch).length > 0) await sb.from('users').update(patch).eq('id', userId)
  }

  if (!userId) return NextResponse.redirect(`${base}/login?erro=oauth`)

  const cookie = await criarSessionCookie(userId)
  const res = NextResponse.redirect(`${base}${next}`)
  res.cookies.set(cookie.name, cookie.value, cookie.options)
  res.cookies.delete('vkv_oauth_state')
  res.cookies.delete('vkv_oauth_next')
  return res
}
