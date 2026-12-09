// Subdomínio da cidade a partir do nome gravado no Local ("Bertioga" →
// "bertioga") — mesmo formato que o middleware.ts espera no host.
export function hostCidade(cidade: string) {
  return cidade.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-')
}

export function urlLocal(cidade: string, slug: string) {
  return `https://${hostCidade(cidade)}.vaikeuvou.app/${slug}`
}
