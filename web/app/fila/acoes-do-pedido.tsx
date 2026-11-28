"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { CircleX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { IndicadorEspera } from "@/components/ui/indicador-espera"
import type { AcaoPedido, ResultadoAcao } from "../../lib/operacao"
import { agirNoPedido } from "./acoes"
import type { AberturaWhatsApp } from "./aba-whatsapp"
import { destinoDaConversa } from "../../lib/convite"

const mensagens = {
  sem_convite: "Para chamar esta pessoa, salve o convite em “Link do grupo”, no topo da fila.",
  acesso: "Esta sessão não tem permissão para alterar pedidos.",
  acao_invalida: "Não foi possível identificar a ação deste pedido.",
  pedido_alterado: "Este pedido mudou. Confira a situação atualizada.",
  indisponivel: "Não foi possível concluir a ação. Tente novamente.",
} satisfies Record<Extract<ResultadoAcao, { ok: false }>["motivo"], string>

const avisoChamada = "A resposta da chamada se perdeu. Confira a situação do pedido antes de continuar."

const rotulosPendentes = {
  conversar: "Abrindo conversa…",
  aprovar: "Aprovando…",
  encerrar: "Encerrando…",
  chamar: "Chamando…",
  confirmar_envio: "Confirmando envio…",
  reabrir: "Reabrindo…",
  desfazer: "Desfazendo…",
  confirmar_entrada: "Confirmando entrada…",
  desistir: "Registrando desistência…",
  encerrar_sem_aceite: "Encerrando…",
} satisfies Record<AcaoPedido, string>

type Alternativa = { url: string; reservaId?: string }
type Props = {
  id: string
  situacao: string
  reservaId: string | null
  aoIniciarChamada: () => void
  atualizar: () => void
  prepararAba: () => AberturaWhatsApp
}

export function AcoesDoPedido({ id, situacao, reservaId, aoIniciarChamada, atualizar, prepararAba }: Props) {
  const emAndamento = useRef(false)
  const [pendente, setPendente] = useState<AcaoPedido | null>(null)
  const [erro, setErro] = useState<string>()
  const [alternativa, setAlternativa] = useState<Alternativa>()
  const linkAlternativo = useRef<HTMLAnchorElement>(null)
  useEffect(() => { linkAlternativo.current?.focus({ preventScroll: true }) }, [alternativa, situacao, reservaId])

  async function agir(acao: AcaoPedido, botao: HTMLButtonElement) {
    if (emAndamento.current) return
    emAndamento.current = true
    botao.focus()
    if (acao === "chamar") aoIniciarChamada()
    const conversa = ["conversar", "chamar", "reabrir"].includes(acao) ? prepararAba() : null
    setPendente(acao)
    setErro(undefined)
    setAlternativa(undefined)

    try {
      const resultado = await agirNoPedido(id, acao, reservaId ?? undefined)
      if (!resultado.ok) {
        conversa?.cancelar()
        setErro(mensagens[resultado.motivo])
        if (resultado.motivo === "pedido_alterado" || resultado.motivo === "acesso") atualizar()
        return
      }
      if (resultado.urlWhatsApp) {
        const url = destinoDaConversa(resultado.urlWhatsApp, navigator)
        const alternativaBloqueada = conversa?.abrir(url) ? undefined : { url, reservaId: resultado.reservaId }
        setAlternativa(alternativaBloqueada)
      } else if (document.activeElement === botao) {
        botao.closest("li")?.querySelector<HTMLElement>(".situacao")?.focus()
      }
      atualizar()
    } catch {
      conversa?.cancelar()
      if (acao === "chamar" && document.activeElement === botao) {
        botao.closest("li")?.querySelector<HTMLElement>(".situacao")?.focus({ preventScroll: true })
      }
      setErro(acao === "chamar" ? avisoChamada : mensagens.indisponivel)
      atualizar()
    } finally {
      emAndamento.current = false
      setPendente(null)
    }
  }

  function botaoAcao(acao: AcaoPedido, rotulo: ReactNode, variant?: "outline" | "ghost", className?: string) {
    return <Button variant={variant} className={className} type="button" aria-disabled={pendente !== null} onClick={e => void agir(acao, e.currentTarget)}>
      {pendente === acao ? <>{rotulosPendentes[acao]} <IndicadorEspera /></> : rotulo}
    </Button>
  }

  return <><div className="acoes-pedido" role="group" aria-label="Ações do pedido" aria-busy={pendente !== null}>
    {situacao === "Para analisar" && <>
      {botaoAcao("conversar", "Conversar no WhatsApp", "outline")}
      {botaoAcao("aprovar", "Aprovar")}
      {botaoAcao("encerrar", <><CircleX aria-hidden="true" />Encerrar pedido</>, "outline",
        "encerrar-pedido border-destructive bg-white text-destructive hover:bg-destructive/10 hover:text-destructive")}
    </>}
    {situacao === "Aguardando vaga" && botaoAcao("chamar", "Chamar")}
    {situacao === "Chamada iniciada" && <>
      {botaoAcao("confirmar_envio", "Confirmar envio")}
      {botaoAcao("reabrir", "Reabrir conversa", "outline")}
      {botaoAcao("desfazer", "Desfazer chamada", "ghost")}
    </>}
    {(situacao === "Convite enviado" || situacao === "A conferir") && <>
      {botaoAcao("confirmar_entrada", "Confirmar entrada")}
      {botaoAcao("desistir", "Registrar desistência", "outline")}
      {situacao === "A conferir" && botaoAcao("encerrar_sem_aceite", "Encerrar sem aceite", "ghost")}
    </>}
    {erro && <p className="aviso-acao" role="alert">{erro}</p>}
    {alternativa && (alternativa.reservaId ? situacao === "Chamada iniciada" && alternativa.reservaId === reservaId : situacao === "Para analisar") && <p className="aviso-acao">
      A conversa não abriu automaticamente. <a ref={linkAlternativo} href={alternativa.url} target={alternativa.url.startsWith("https://wa.me/") ? "_blank" : "_self"} rel="noopener noreferrer" onClick={evento => {
        if (alternativa.url.startsWith("whatsapp:")) return
        if (!evento.ctrlKey && !evento.metaKey && !evento.shiftKey && !evento.altKey && prepararAba().abrir(alternativa.url)) evento.preventDefault()
      }}>Abrir a conversa</a>
    </p>}
  </div><span className="sr-only" role="status">{pendente ? rotulosPendentes[pendente] : ""}</span></>
}
