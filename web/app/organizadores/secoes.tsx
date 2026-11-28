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
  ["Serve para um workshop de 20 vagas?", "Sim. Sua equipe recebe as inscrições, acompanha quem já entrou e chama a próxima pessoa quando alguém desiste."],
  ["Como acesso o Free?", "Selecione “Acessar o Free” e entre com sua conta de equipe. Se a sua organização ainda não tem acesso, solicite a ativação na tela de entrada."],
  ["Quem decide quem recebe o convite?", "Sua equipe aprova quem pode entrar. No Free, vocês enviam o convite. No Pro, a fila chama o próximo aprovado automaticamente. No Premium, o Orb segue essas mesmas regras para combinar horários e resolver trocas. Se o pedido exigir uma exceção, ele chama sua equipe."],
  ["O que posso pedir ao Orb pelo WhatsApp?", "Por exemplo, “Orb, crie o workshop de sábado, das 14h às 16h, com 20 vagas, e me envie o QR Code”. O Orb cria o evento no OrbCommu, registra o horário no Google Calendar da equipe, se conectado, e devolve o código de inscrição na conversa. O Premium inclui as automações do Pro. Durante o evento, você também pode pedir ao Orb que chame os próximos aprovados e avise quem respondeu."],
  ["O Orb pode criar grupos e adicionar pessoas?", "A integração de grupos da Meta exige uma conta comercial oficial (OBA) e permite criar grupos de até 8 participantes. Nesses grupos, o Orb envia o link de convite. A pessoa escolhe entrar e, quando houver pedido de entrada, o Orb pode aprová-lo conforme as regras da equipe. Para um grupo maior já existente, o Orb pode enviar aos aprovados o link fornecido pela organização."],
  ["E se o grupo já estiver lotado?", "O pedido aprovado continua na fila. Quando houver espaço, a equipe pode convidar a próxima pessoa e conferir a entrada."],
  ["Como sei qual divulgação trouxe cliques?", "Cada canal pode ter um link identificado ou um QR. Quando alguém abre esse link, o clique fica associado à divulgação de origem."],
  ["Como funciona a mensalidade?", "O Free é gratuito. Os planos pagos têm mensalidade fixa por organização. Você pode entrar na lista de espera sem iniciar uma assinatura."],
  ["O preço muda com o número de inscritos?", "O valor mensal do plano é o mesmo, independentemente de quantas pessoas se inscrevam nas suas turmas ou eventos."],
  ["Como entro na fila do Pro ou do Premium?", "Escolha o plano e deixe um e-mail ou WhatsApp. A confirmação aparece na tela assim que seu contato entra na lista de espera daquele plano."],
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
