import { NextRequest, NextResponse } from 'next/server'
import { randomUUID, randomBytes, createHash } from 'crypto'

// Início do login "Entrar com o TikTok" — mesmo padrão do Google/Facebook
// (ver app/api/auth/google/route.ts). Fica sem botão público por enquanto
// (app ainda em sandbox) — só funciona pra contas cadastradas como usuário
// de teste no painel do TikTok, por isso o acesso é só por esta URL direta.
//
// TikTok exige PKCE (code_challenge/code_verifier) — diferente de
// Google/Facebook, que não pedem isso pra esse tipo de fluxo web. Sem isso
// o TikTok recusa com erro "code_challenge".
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get('next') || '/meus-convites'
  const state = randomUUID()
  const redirectUri = `${req.nextUrl.origin}/api/auth/callback/tiktok`

  const codeVerifier = randomBytes(32).toString('base64url')
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url')

  const url = new URL('https://www.tiktok.com/v2/auth/authorize/')
  url.searchParams.set('client_key', process.env.TIKTOK_CLIENT_KEY!)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('state', state)
  url.searchParams.set('scope', 'user.info.basic')
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('code_challenge', codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')

  const res = NextResponse.redirect(url)
  res.cookies.set('vkv_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  res.cookies.set('vkv_oauth_next', next, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  res.cookies.set('vkv_oauth_verifier', codeVerifier, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/' })
  return res
}
