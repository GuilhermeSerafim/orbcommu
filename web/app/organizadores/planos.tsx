import { Check } from "lucide-react"
import { DicaWhatsApp } from "@/components/dica-whatsapp"
import { BotaoSolicitarAcesso } from "./inscricao"
import { AcessoFree } from "./acesso-free"
import estilos from "./landing.module.css"

const planos = [
  {
    nome: "Free",
    mensalidade: 0,
    chamada: "Você envia cada convite",
    recursos: [
      "Receba pedidos por link ou QR.",
      "Escolha quem chamar e envie o convite pelo WhatsApp.",
      "Marque quem entrou e veja quem ainda espera.",
    ],
  },
  {
    nome: "Pro",
    mensalidade: 79,
    chamada: "O OrbCommu envia os convites",
    recursos: [
      "Quando abre uma vaga, o próximo aprovado recebe o convite.",
      "Os lembretes seguem os prazos que sua equipe define.",
      "Se o convite vencer, a fila chama a próxima pessoa.",
    ],
  },
  {
    nome: "Premium",
    mensalidade: 249,
    chamada: "Gerencie eventos e filas pelo WhatsApp",
    recursos: [
      "Peça ao Orb, seu agente autônomo de IA, para chamar os próximos aprovados e resumir a fila.",
      "Crie um evento e receba o QR Code de inscrição na conversa, pronto para divulgar.",
      "Mudou o horário? O Orb atualiza o evento no Google Calendar conectado.",
    ],
  },
] as const

export function Planos() {
  return <section id="planos" className={estilos.planos} aria-labelledby="titulo-planos">
    <div className={estilos.larguraFechamento}>
      <h2 id="titulo-planos">Compare os planos</h2>
      <p className={estilos.introducaoPlanos}>Valores mensais por organização. O acesso ao Pro e ao Premium é por lista de espera.</p>
      <div className={estilos.opcoesPlanos}>
        {planos.map(({ nome, mensalidade, chamada, recursos }) => {
          const pro = nome === "Pro"
          return <article key={nome} aria-labelledby={`plano-${nome}`} className={pro ? estilos.planoPro : undefined}>
            <header className={estilos.topoPlano}>
              <h3 id={`plano-${nome}`}>
                {nome}
                {nome === "Premium" && <img className={estilos.simboloOrb} src="/organizadores/orb.webp" width={24} height={24} alt="" />}
              </h3>
              <p className={estilos.precoPlano}><strong>R$ {mensalidade}</strong><span>/mês</span></p>
            </header>
            <p className={estilos.chamadaPlano}>{chamada}</p>
            <div className={estilos.corpoPlano}>
              <ul className={estilos.recursosPlano}>
                {recursos.map(recurso => <li key={recurso}><Check size={16} aria-hidden="true" />{recurso}</li>)}
              </ul>
              {nome === "Free" && <DicaWhatsApp className={estilos.dicaWhatsApp} />}
            </div>
            {nome === "Free" ? <AcessoFree /> : <BotaoSolicitarAcesso plano={nome} />}
          </article>
        })}
      </div>
    </div>
  </section>
}
