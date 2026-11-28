import { AcessoFree } from "./acesso-free"
import { AcordeaoDuvidas } from "./acordeao-duvidas"
import { Planos } from "./planos"
import { PlusIcon } from "lucide-react"
import estilos from "./landing.module.css"

export const secoes = [
  ["como-funciona", "Como funciona"],
  ["distribuicao", "Distribuição"],
  ["relatorios", "Relatórios"],
  ["planos", "Planos"],
  ["duvidas", "Dúvidas"],
] as const

const etapas = [
  ["Inscrição", "Divulgue um único formulário", "Compartilhe o link ou mostre o QR no encontro. Cada pessoa envia o próprio pedido pelo celular."],
  ["Fila", "Veja quem espera pela vaga", "Os pedidos aparecem em ordem de chegada. Sua equipe analisa cada inscrição e aprova quem pode receber o convite."],
  ["Convite", "Chame a próxima pessoa", "Quando uma vaga abrir, envie o convite pelo WhatsApp. Depois de conferir quem entrou, registre a confirmação na fila."],
]

const perguntas = [
  ["Como organizo as inscrições de uma turma com 20 vagas?", "Compartilhe o link ou o QR Code de inscrição. Os pedidos aparecem no painel em ordem de chegada. Sua equipe escolhe quem convidar para as 20 vagas. Se alguém desistir, a fila mostra quem ainda espera."],
  ["Como acesso o plano Free?", "Clique em “Acessar o Free” e entre com o e-mail e a senha da sua conta de equipe. O painel abre na fila de pedidos."],
  ["Como sei quem já entrou no grupo?", "Depois de enviar o convite, confira no WhatsApp se a pessoa entrou. Abra o pedido no painel e clique em “Confirmar entrada”. Assim sua equipe distingue quem recebeu o convite de quem já está no grupo."],
  ["Como descubro qual divulgação trouxe mais inscrições?", "Use um link de divulgação para cada canal. No painel, cada divulgação mostra quantas vezes o formulário foi aberto, quantas pessoas pediram para entrar e quantas tiveram a entrada confirmada. O QR Code e o link da mesma divulgação contam juntos."],
  ["Qual é a diferença entre Free, Pro e Premium?", "No Free, sua equipe analisa os pedidos e envia cada convite. O Pro automatiza os convites e lembretes conforme as regras da equipe. O Premium inclui o Pro e acrescenta o Orb, que recebe comandos pelo WhatsApp. A mensalidade dos planos pagos é por organização."],
  ["O que posso pedir ao Orb pelo WhatsApp?", "No Premium, você pode pedir “Orb, crie o workshop de sábado com 20 vagas e me mande o QR Code de inscrição”. Se a equipe conectar o Google Calendar, o Orb também pode atualizar o horário na agenda. Durante as inscrições, você pode pedir que ele chame os próximos aprovados."],
  ["Posso usar um grupo de WhatsApp que já existe?", "Sim. Sua equipe pode usar o link de convite do grupo atual. A pessoa recebe o link e escolhe entrar. No Premium, o Orb também pode criar grupos de até 8 participantes e aprovar pedidos de entrada quando a equipe usa uma conta comercial oficial elegível na plataforma do WhatsApp."],
  ["Como solicito acesso ao Pro ou ao Premium?", "Escolha o plano em “Compare os planos” e deixe seu e-mail ou WhatsApp. A confirmação aparece na tela. Entrar na lista de espera é gratuito e não inicia uma assinatura."],
] as const

export function ComoFunciona() {
  return (
    <section id="como-funciona" className={estilos.comoFunciona} aria-labelledby="titulo-como-funciona">
      <div className={estilos.largura}>
        <h2 id="titulo-como-funciona">Do pedido ao convite, em três passos.</h2>
        <div className={estilos.etapas}>
          {etapas.map(([etapa, titulo, texto]) => (
            <article key={etapa}>
              <small>{etapa}</small>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
        <aside className={estilos.pesquisa} aria-labelledby="titulo-pesquisa">
          <h3 id="titulo-pesquisa">Por que criamos essa fila</h3>
          <p>Na pesquisa que deu origem ao OrbCommu, uma administradora de comunidade contou que recebeu muitos pedidos por cerca de três dias depois de uma divulgação. A equipe conferia os cadastros em uma planilha.</p>
        </aside>
      </div>
    </section>
  )
}

export function Fechamento() {
  return (
    <div className={estilos.fechamento}>
      <Planos />
      <section id="duvidas" className={estilos.duvidas} aria-labelledby="titulo-duvidas">
        <div className={estilos.larguraFechamento}>
          <h2 id="titulo-duvidas">Dúvidas frequentes</h2>
          <AcordeaoDuvidas perguntas={perguntas} />
          <noscript>
            {perguntas.map(([pergunta, resposta]) => (
              <details key={pergunta} className={estilos.itemDuvida}>
                <summary className={estilos.pergunta}>{pergunta}<PlusIcon aria-hidden="true" /></summary>
                <p className={estilos.resposta}>{resposta}</p>
              </details>
            ))}
          </noscript>
        </div>
      </section>
      <section className={estilos.chamadaFinal} aria-labelledby="titulo-chamada-final">
        <div className={estilos.larguraFechamento}>
          <h2 id="titulo-chamada-final">Quem você vai chamar na próxima vaga?</h2>
          <p>Acesse a fila no Free para enviar o próximo convite. Para automatizar os convites ou distribuir vagas entre turmas, escolha um plano pago e entre na lista de espera.</p>
          <div className={estilos.acoesFinais}>
            <AcessoFree />
            <a href="#planos">Comparar planos</a>
          </div>
        </div>
      </section>
    </div>
  )
}

export function Rodape() {
  return (
    <footer className={estilos.rodape}>
      <div className={estilos.larguraFechamento}>
        <p>Criado por <a href="https://guiler.vercel.app/">Guiler</a></p>
        <p>© Todos os direitos reservados.</p>
      </div>
    </footer>
  )
}
