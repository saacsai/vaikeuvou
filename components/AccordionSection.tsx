// Seções recolhíveis do formulário de edição dos painéis (evento e Local) —
// diferente do wizard de criação (passos forçados em sequência), aqui quem já
// conhece o evento/Local abre direto a seção que quer mexer, sem navegar
// pelas outras. Decisão da sessão de brainstorming 2026-10-03.
export default function AccordionSection({ titulo, aberta, onToggle, children }: {
  titulo: string
  aberta: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-left transition-colors"
      >
        <span className="text-sm font-bold text-gray-900">{titulo}</span>
        <span className={`text-gray-400 text-xs transition-transform ${aberta ? 'rotate-180' : ''}`}>▾</span>
      </button>
      {aberta && <div className="p-4 space-y-5">{children}</div>}
    </div>
  )
}
