import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

// Início do login "Entrar com o Google" — redireciona pro consentimento do
// Google. O `state` protege contra CSRF (alguém forjar um callback sem ter
// passado por aqui) e viaja num cookie curto, comparado no callback.
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get('next') || '/meus-convites'
  const state = randomUUID()

  // redirect_uri precisa bater exatamente com o que o navegador acessou
  // (localhost em dev, live.vaikeuvou.app em produção) — os dois precisam
  // estar cadastrados como URI autorizada no Google Cloud Console.
  const redirectUri = `${req.nextUrl.origin}/api/auth/callback/google`

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)

  const res = NextResponse.redirect(url)
  res.cookies.set('vkv_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  res.cookies.set('vkv_oauth_next', next, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  return res
}
