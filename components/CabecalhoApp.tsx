import Image from 'next/image'
import { ProfilePopover } from '@/components/AppHeaderNav'

type Trilha = { label: string; href?: string }

type Props = {
  trilha: Trilha[]
  usuario?: { name: string | null; avatar_url: string | null } | null
  podeCriarPost?: boolean
  podeConvidarLocal?: boolean
}

// Mesmo cabeçalho de /meus-locais e do Painel do Local: logo » trilha, com o
// popover de perfil quando tem sessão. Última etapa da trilha vira o título.
export default function CabecalhoApp({ trilha, usuario, podeCriarPost, podeConvidarLocal }: Props) {
  const perfil = usuario && (
    <ProfilePopover userName={usuario.name} userAvatar={usuario.avatar_url} podeCriarPost={podeCriarPost} podeConvidarLocal={podeConvidarLocal} />
  )
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-x-2 gap-y-1 mb-8">
      <div className="flex items-center justify-between md:contents">
        <a href="https://vaikeuvou.app" className="flex-shrink-0">
          <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-[43px] md:h-[47px] w-auto -mt-[25px]" />
        </a>
        <div className="flex items-center gap-1 md:hidden">{perfil}</div>
      </div>
      <div className="flex items-center gap-x-2 flex-wrap md:flex-1 min-w-0">
        {trilha.map((t, i) => {
          const ultimo = i === trilha.length - 1
          return (
            <span key={i} className="contents">
              <span className="text-gray-300 text-sm whitespace-nowrap">»</span>
              {ultimo ? (
                <span className="text-brand font-bold text-[25px] truncate">{t.label}</span>
              ) : t.href ? (
                <a href={t.href} className="text-gray-400 hover:text-gray-600 text-sm whitespace-nowrap">{t.label}</a>
              ) : (
                <span className="text-gray-400 text-sm whitespace-nowrap">{t.label}</span>
              )}
            </span>
          )
        })}
      </div>
      <div className="hidden md:flex items-center gap-1 flex-shrink-0">{perfil}</div>
    </div>
  )
}
