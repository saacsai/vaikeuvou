'use client'

import { useState } from 'react'
import { parseVideoLocal } from '@/lib/video'

// Reels do Local. YouTube: mostra só a miniatura vertical (9:16) e carrega o
// player ao clicar — o embed do YouTube é pesado e a página do Local precisa
// abrir rápido no 4G. Instagram: só botão pra fora (sem embed confiável).
export default function LocalVideo({ url }: { url: string | null | undefined }) {
  const [tocando, setTocando] = useState(false)
  const video = parseVideoLocal(url)
  if (!video) return null

  if (video.tipo === 'instagram') {
    return (
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50"
      >
        ▶ Ver vídeo no Instagram
      </a>
    )
  }

  return (
    <div className="relative w-full max-w-[280px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-black">
      {tocando ? (
        <iframe
          src={`https://www.youtube.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`}
          title="Vídeo do local"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <button type="button" onClick={() => setTocando(true)} className="absolute inset-0 w-full h-full group" aria-label="Tocar vídeo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" className="w-full h-full object-cover" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-16 h-16 rounded-full bg-black/60 group-hover:bg-brand flex items-center justify-center text-white text-2xl pl-1 transition-colors">▶</span>
          </span>
        </button>
      )}
    </div>
  )
}
