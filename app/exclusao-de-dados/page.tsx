import { getSession, canAccessPautas } from '@/lib/auth'
import InfoPageShell from '@/components/InfoPageShell'

export default async function ExclusaoDeDadosPage() {
  const session = await getSession()
  return (
    <InfoPageShell
      title="Exclusão de dados"
      userName={session?.users.name ?? null}
      userAvatar={session?.users.avatar_url ?? null}
      podeCriarPost={canAccessPautas(session?.users)}
    >
      <div className="max-w-2xl mx-auto space-y-6 pb-6 text-sm text-gray-700 leading-relaxed">
        <p>
          Você pode pedir a exclusão da sua conta e de todos os seus dados pessoais do vaikeuvou a
          qualquer momento, inclusive se você entrou com o login do Google, Facebook ou TikTok.
        </p>

        <p>
          Envie um email para{' '}
          <a href="mailto:fale@vaikeuvou.app?subject=Exclus%C3%A3o%20de%20dados" className="text-brand font-semibold hover:underline">
            fale@vaikeuvou.app
          </a>{' '}
          com o assunto <strong>&quot;Exclusão de dados&quot;</strong>, informando o telefone ou
          email usado no seu cadastro.
        </p>

        <div>
          <h2 className="font-semibold text-gray-900 mb-2">O que é excluído</h2>
          <ul className="list-disc list-inside space-y-1">
            <li>Seu nome, foto, email, telefone e demais dados de perfil</li>
            <li>A ligação entre sua conta e os eventos/locais que você confirmou presença ou criou</li>
          </ul>
        </div>

        <p>
          Processamos o pedido em até 15 dias úteis e confirmamos por email quando a exclusão for
          concluída.
        </p>

        <section className="text-center space-y-1 text-xs text-gray-400 pt-6 border-t border-gray-100">
          <p className="font-semibold text-gray-500">Luciano Maeda Estratégia Empresarial LTDA</p>
          <p>CNPJ 44.636.556/0001-44 — Santo André/SP</p>
        </section>
      </div>
    </InfoPageShell>
  )
}
