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
  const codeVerifier = store.get('vkv_oauth_verifier')?.value

  if (!code || !state || state !== expectedState || !codeVerifier) {
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }

  // Precisa ser idêntico ao redirect_uri usado em /api/auth/tiktok
  const redirectUri = `${base}/api/auth/callback/tiktok`

  const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      client_key:    process.env.TIKTOK_CLIENT_KEY!,
      client_secret: process.env.TIKTOK_CLIENT_SECRET!,
      code,
      redirect_uri:  redirectUri,
      grant_type:    'authorization_code',
      code_verifier: codeVerifier,
    }),
  })
  if (!tokenRes.ok) {
    console.error('Erro ao trocar code por token TikTok:', await tokenRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const { access_token } = await tokenRes.json()

  const infoUrl = new URL('https://open.tiktokapis.com/v2/user/info/')
  infoUrl.searchParams.set('fields', 'open_id,display_name,avatar_url')

  const infoRes = await fetch(infoUrl, {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  if (!infoRes.ok) {
    console.error('Erro ao buscar dados TikTok:', await infoRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const { data } = await infoRes.json()
  const info: { open_id: string; display_name?: string; avatar_url?: string } = data.user

  // TikTok não dá email — a pessoa fica sem esse campo (igual já acontece
  // hoje com quem entra só por telefone).
  let userId: string
  try {
    userId = await acharOuCriarUsuarioOAuth({
      coluna: 'tiktok_id',
      providerId: info.open_id,
      name: info.display_name,
      avatarUrl: info.avatar_url,
    })
  } catch (err) {
    console.error(err)
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  await atualizarPerfilSeVazio(userId, info.display_name, info.avatar_url)

  const cookie = await criarSessionCookie(userId)
  const res = NextResponse.redirect(`${base}${next}`)
  res.cookies.set(cookie.name, cookie.value, cookie.options)
  res.cookies.delete('vkv_oauth_state')
  res.cookies.delete('vkv_oauth_next')
  res.cookies.delete('vkv_oauth_verifier')
  return res
}
