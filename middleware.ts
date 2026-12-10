import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Subdomínio por cidade (ex: bertioga.vaikeuvou.app) — reescreve por baixo
// dos panos pra dentro de /cidades/<cidade>/..., sem a pessoa ver essa rota
// na URL. Generaliza sozinho pra qualquer cidade nova (só precisa do DNS +
// Vercel, nenhuma mudança de código aqui) — ver
// vaikeuvou_pivot_b2b2c_curadoria.md. "live" e "www" nunca são tratados
// como cidade.
const CIDADE_HOST_RE = /^([a-z0-9-]+)\.vaikeuvou\.app$/

// Rotas compartilhadas (login, convite, dashboard etc.) precisam continuar
// funcionando idênticas não importa o host — só o que NÃO é nenhuma dessas
// vira conteúdo de cidade (home "/" ou "/<slug-do-local>"). Atualizar essa
// lista sempre que uma rota de nível raiz nova entrar em app/.
const ROTAS_COMPARTILHADAS = [
  'admin', 'checkin', 'como-funciona', 'convidar-local', 'convite', 'criar',
  'dashboard', 'e', 'embed', 'exclusao-de-dados', 'fale', 'g', 'grupo', 'historia',
  'login', 'meus-convites', 'meus-locais', 'painel-local', 'perfil', 'v',
]

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const match = host.match(CIDADE_HOST_RE)
  const primeiroSegmento = request.nextUrl.pathname.split('/')[1] ?? ''

  if (match && match[1] !== 'live' && match[1] !== 'www' && !ROTAS_COMPARTILHADAS.includes(primeiroSegmento)) {
    const cidade = match[1]
    const url = request.nextUrl.clone()
    url.pathname = `/cidades/${cidade}${request.nextUrl.pathname}`
    return NextResponse.rewrite(url)
  }

  if (request.nextUrl.pathname === '/meus-convites') {
    const token = request.cookies.get('vkv_session')?.value
    if (!token) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', request.nextUrl.pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next|api|.*\\..*).*)'],
}
