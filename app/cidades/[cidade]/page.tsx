import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import type { Local } from '@/lib/supabase'

type Props = { params: Promise<{ cidade: string }> }

// Home do subdomínio de cidade (ex: bertioga.vaikeuvou.app) — diretório de
// Locais ativos. Maquete aprovada em vaikeuvou_pivot_b2b2c_curadoria.md.
export default async function CidadePage({ params }: Props) {
  const { cidade } = await params
  const sb = getSupabase()

  const { data: locais } = await sb
    .from('locals')
    .select('id, slug, nome, categoria, descricao, foto_url')
    .ilike('cidade', cidade)
    .eq('ativo', true)
    .order('created_at', { ascending: false })

  if (!locais) notFound()

  const nomeCidade = cidade.charAt(0).toUpperCase() + cidade.slice(1)

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
        <a href="https://vaikeuvou.app">
          <Image src="/logo.png" alt="vaikeuvou" width={1230} height={315} className="h-9 w-auto" />
        </a>
        <span className="text-sm font-semibold text-brand">{nomeCidade}</span>
      </div>

      <div className="max-w-5xl mx-auto px-4 pb-16">
        <h1 className="text-3xl font-extrabold mb-1">Vai com a galera</h1>
        <p className="text-gray-400 text-sm mb-8">
          Os locais mais legais de {nomeCidade}, com desconto de verdade pra quem chama os amigos.
        </p>

        {locais.length === 0 ? (
          <p className="text-gray-400 text-sm py-12 text-center">Nenhum Local cadastrado em {nomeCidade} ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(locais as Pick<Local, 'id' | 'slug' | 'nome' | 'categoria' | 'descricao' | 'foto_url'>[]).map(local => (
              <a key={local.id} href={`/${local.slug}`} className="block border border-gray-100 rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
                <div className="h-36 bg-gray-100">
                  {local.foto_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={local.foto_url} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-4">
                  {local.categoria && (
                    <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#FF6600] mb-1">{local.categoria}</p>
                  )}
                  <p className="font-bold text-lg">{local.nome}</p>
                  {local.descricao && <p className="text-xs text-gray-400 mt-1.5 line-clamp-2">{local.descricao}</p>}
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
