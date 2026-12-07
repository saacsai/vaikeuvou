type Props = { params: Promise<{ cidade: string }> }

// Placeholder pra provar o roteamento por host (middleware.ts) antes de
// construir a home de verdade (maquete aprovada, ver
// vaikeuvou_pivot_b2b2c_curadoria.md). bertioga.vaikeuvou.app/ cai aqui.
export default async function CidadePage({ params }: Props) {
  const { cidade } = await params

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <p className="text-gray-400 text-sm">
        Em construção — <span className="font-semibold text-gray-700 capitalize">{cidade}</span>
      </p>
    </div>
  )
}
