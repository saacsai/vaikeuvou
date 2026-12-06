import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { acharOuCriarUsuarioOAuth, atualizarPerfilSeVazio, criarSessionCookie } from '@/lib/auth'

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

  const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  if (!infoRes.ok) {
    console.error('Erro ao buscar userinfo Google:', await infoRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const info: { sub: string; email?: string; name?: string; picture?: string } = await infoRes.json()

  let userId: string
  try {
    userId = await acharOuCriarUsuarioOAuth({
      coluna: 'google_id',
      providerId: info.sub,
      email: info.email,
      name: info.name,
      avatarUrl: info.picture,
    })
  } catch (err) {
    console.error(err)
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  await atualizarPerfilSeVazio(userId, info.name, info.picture)

  const cookie = await criarSessionCookie(userId)
  const res = NextResponse.redirect(`${base}${next}`)
  res.cookies.set(cookie.name, cookie.value, cookie.options)
  res.cookies.delete('vkv_oauth_state')
  res.cookies.delete('vkv_oauth_next')
  return res
}
