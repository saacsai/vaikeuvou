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

  // Precisa ser idêntico ao redirect_uri usado em /api/auth/facebook
  const redirectUri = `${base}/api/auth/callback/facebook`

  const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token')
  tokenUrl.searchParams.set('client_id', process.env.FACEBOOK_CLIENT_ID!)
  tokenUrl.searchParams.set('client_secret', process.env.FACEBOOK_CLIENT_SECRET!)
  tokenUrl.searchParams.set('redirect_uri', redirectUri)
  tokenUrl.searchParams.set('code', code)

  const tokenRes = await fetch(tokenUrl)
  if (!tokenRes.ok) {
    console.error('Erro ao trocar code por token Facebook:', await tokenRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const { access_token } = await tokenRes.json()

  const infoUrl = new URL('https://graph.facebook.com/me')
  infoUrl.searchParams.set('fields', 'id,name,email,picture.width(200).height(200)')
  infoUrl.searchParams.set('access_token', access_token)

  const infoRes = await fetch(infoUrl)
  if (!infoRes.ok) {
    console.error('Erro ao buscar dados Facebook:', await infoRes.text())
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  const info: { id: string; email?: string; name?: string; picture?: { data?: { url?: string } } } = await infoRes.json()
  const picture = info.picture?.data?.url

  let userId: string
  try {
    userId = await acharOuCriarUsuarioOAuth({
      coluna: 'facebook_id',
      providerId: info.id,
      email: info.email,
      name: info.name,
      avatarUrl: picture,
    })
  } catch (err) {
    console.error(err)
    return NextResponse.redirect(`${base}/login?erro=oauth`)
  }
  await atualizarPerfilSeVazio(userId, info.name, picture)

  const cookie = await criarSessionCookie(userId)
  const res = NextResponse.redirect(`${base}${next}`)
  res.cookies.set(cookie.name, cookie.value, cookie.options)
  res.cookies.delete('vkv_oauth_state')
  res.cookies.delete('vkv_oauth_next')
  return res
}
