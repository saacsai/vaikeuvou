// Link de vídeo do Local → como exibir. YouTube (inclusive Shorts) toca
// embutido; Instagram não tem embed confiável sem token da Meta, então vira
// só um link pra fora.
export type VideoLocal =
  | { tipo: 'youtube'; id: string }
  | { tipo: 'instagram'; url: string }

export function parseVideoLocal(raw: string | null | undefined): VideoLocal | null {
  const url = raw?.trim()
  if (!url) return null

  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if (yt) return { tipo: 'youtube', id: yt[1] }

  if (/instagram\.com\//.test(url)) {
    return { tipo: 'instagram', url: url.startsWith('http') ? url : `https://${url}` }
  }

  return null
}
