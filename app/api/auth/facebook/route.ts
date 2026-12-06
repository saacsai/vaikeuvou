import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

// Início do login "Entrar com o Facebook" — mesmo padrão do Google
// (ver app/api/auth/google/route.ts).
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get('next') || '/meus-convites'
  const state = randomUUID()
  const redirectUri = `${req.nextUrl.origin}/api/auth/callback/facebook`

  const url = new URL('https://www.facebook.com/v21.0/dialog/oauth')
  url.searchParams.set('client_id', process.env.FACEBOOK_CLIENT_ID!)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('state', state)
  url.searchParams.set('scope', 'email,public_profile')
  url.searchParams.set('response_type', 'code')

  const res = NextResponse.redirect(url)
  res.cookies.set('vkv_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  res.cookies.set('vkv_oauth_next', next, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  return res
}
