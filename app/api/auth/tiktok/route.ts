import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

// Início do login "Entrar com o TikTok" — mesmo padrão do Google/Facebook
// (ver app/api/auth/google/route.ts). Fica sem botão público por enquanto
// (app ainda em sandbox) — só funciona pra contas cadastradas como usuário
// de teste no painel do TikTok, por isso o acesso é só por esta URL direta.
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get('next') || '/meus-convites'
  const state = randomUUID()
  const redirectUri = `${req.nextUrl.origin}/api/auth/callback/tiktok`

  const url = new URL('https://www.tiktok.com/v2/auth/authorize/')
  url.searchParams.set('client_key', process.env.TIKTOK_CLIENT_KEY!)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('state', state)
  url.searchParams.set('scope', 'user.info.basic')
  url.searchParams.set('response_type', 'code')

  const res = NextResponse.redirect(url)
  res.cookies.set('vkv_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  res.cookies.set('vkv_oauth_next', next, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  return res
}
