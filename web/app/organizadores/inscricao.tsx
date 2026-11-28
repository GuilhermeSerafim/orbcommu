"use client"

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { IndicadorEspera } from "@/components/ui/indicador-espera"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Inscricao } from "@/lib/demonstracao"
import estilos from "./landing.module.css"

const rotuloPendente = "Enviando…"
const interesses = { Free: "free", Pro: "pro", Premium: "premium" } as const
type Plano = keyof typeof interesses
type Sessao = { disparador: HTMLButtonElement; id: number; plano: Plano }

const AbrirInscricao = createContext<((plano: Plano, disparador: HTMLButtonElement) => void) | null | undefined>(undefined)

export function InscricaoProvider({ children }: { children: ReactNode }) {
  const [interativo, habilitar] = useState(false)
  const [abertura, definirAbertura] = useState<Sessao | null>(null)
  const sessaoAtual = useRef<Sessao | null>(null)
  const sequencia = useRef(0)
  const dialogo = useRef<HTMLDialogElement>(null)
  const voltar = useRef<HTMLButtonElement>(null)
  const [confirmado, confirmar] = useState(false)

  useEffect(() => habilitar(true), [])

  useLayoutEffect(() => {
    if (abertura && !dialogo.current?.open) dialogo.current?.showModal()
  }, [abertura])

  useEffect(() => {
    if (confirmado) voltar.current?.focus()
  }, [confirmado])

  function fechar() {
    dialogo.current?.close()
  }

  function abrir(plano: Plano, disparador: HTMLButtonElement) {
    const sessao = { plano, disparador, id: ++sequencia.current }
    sessaoAtual.current = sessao
    confirmar(false)
    definirAbertura(sessao)
  }

  function aoFechar() {
    // O evento close pode chegar depois de uma nova abertura.
    if (dialogo.current?.open) return
    const sessao = sessaoAtual.current
    sessaoAtual.current = null
    definirAbertura(null)
    confirmar(false)
    const foco = document.activeElement
    if (!foco || foco === document.body || dialogo.current?.contains(foco)) {
      sessao?.disparador.focus()
    }
  }

  return (
    <AbrirInscricao.Provider value={interativo ? abrir : null}>
      {children}
      <dialog ref={dialogo} className={estilos.dialogo} aria-labelledby="inscricao-titulo" onClose={aoFechar}>
        <header className={estilos.cabecalhoDialogo}>
          <h2 id="inscricao-titulo">
            {confirmado ? "Solicitação recebida" : abertura?.plano === "Free" ? "Solicitar acesso ao Free" : abertura && `Fila de acesso ao ${abertura.plano}`}
          </h2>
          <Button type="button" variant="ghost" size="icon" className={estilos.fechar} aria-label="Fechar" onClick={fechar}>
            ×
          </Button>
        </header>
        <div role="status">
          {confirmado && abertura && <p className={estilos.textoDialogo}>{abertura.plano === "Free"
            ? "Pedido de acesso ao Free recebido."
            : `Você está na fila do ${abertura.plano}.`}</p>}
        </div>
        {confirmado ? (
          <Button ref={voltar} type="button" className={estilos.acaoDialogo} onClick={fechar}>
            Voltar à página
          </Button>
        ) : abertura && (
          <Formulario key={abertura.id} plano={abertura.plano} aoConfirmar={() => {
            if (sessaoAtual.current === abertura && dialogo.current?.open) confirmar(true)
          }} />
        )}
      </dialog>
    </AbrirInscricao.Provider>
  )
}

export function BotaoSolicitarAcesso({ plano }: { plano: Plano }) {
  const abrir = useContext(AbrirInscricao)
  if (abrir === undefined) throw new Error("BotaoSolicitarAcesso requer InscricaoProvider")

  return (
    <Button
      type="button"
      variant={plano === "Free" ? "link" : "default"}
      className={plano === "Free" ? estilos.pedirAtivacao : estilos.botaoPlano}
      aria-haspopup="dialog"
      disabled={!abrir}
      onClick={evento => abrir?.(plano, evento.currentTarget)}
    >
      {plano === "Free" ? "Solicitar acesso ao Free" : `Entrar na fila do ${plano}`}
      {plano !== "Free" && <span aria-hidden="true">→</span>}
    </Button>
  )
}

function Formulario({ plano, aoConfirmar }: { plano: Plano; aoConfirmar: () => void }) {
  const [canal, escolherCanal] = useState<Inscricao["canal"]>("email")
  const [contato, preencherContato] = useState("")
  const [erro, informarErro] = useState<"contato" | "envio" | null>(null)
  const [pendente, aguardar] = useState(false)
  const requisicao = useRef<AbortController | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const email = canal === "email"

  useEffect(() => () => requisicao.current?.abort(), [])

  function trocarCanal(novoCanal: Inscricao["canal"]) {
    escolherCanal(novoCanal)
    preencherContato("")
    informarErro(null)
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (requisicao.current) return

    const envio = new AbortController()
    requisicao.current = envio
    aguardar(true)
    informarErro(null)

    try {
      const resposta = await fetch("/api/demonstracao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canal, contato, interesse: interesses[plano] } satisfies Inscricao),
        signal: envio.signal,
      })
      if (resposta.status === 422) {
        informarErro("contato")
        campo.current?.focus()
        return
      }
      if (resposta.status === 200 && (await resposta.json())?.recebido === true && !envio.signal.aborted) {
        aoConfirmar()
        return
      }
      informarErro("envio")
    } catch {
      if (!envio.signal.aborted) informarErro("envio")
    } finally {
      requisicao.current = null
      aguardar(false)
    }
  }

  return (
    <>
      <p className={estilos.textoDialogo}>{plano === "Free"
        ? "Informe um contato para solicitar a ativação do Free na sua organização."
        : `Deixe seu e-mail ou WhatsApp para entrar na lista de espera do ${plano}. A inscrição é gratuita.`}</p>
      <form onSubmit={enviar} noValidate>
        <fieldset className={estilos.canais} disabled={pendente}>
          <legend>Como prefere ser contatado?</legend>
          <Label>
            <input type="radio" name="canal" value="email" checked={email} onChange={() => trocarCanal("email")} />
            <span>E-mail</span>
          </Label>
          <Label>
            <input type="radio" name="canal" value="whatsapp" checked={!email} onChange={() => trocarCanal("whatsapp")} />
            <span>WhatsApp</span>
          </Label>
        </fieldset>
        <Label className={estilos.rotuloContato} htmlFor="inscricao-contato">{email ? "E-mail" : "WhatsApp com DDD"}</Label>
        <Input
          id="inscricao-contato"
          ref={campo}
          className={estilos.contato}
          type={email ? "email" : "tel"}
          autoComplete={email ? "email" : "tel"}
          placeholder={email ? "voce@exemplo.com" : "(11) 99999-0000"}
          value={contato}
          onChange={evento => {
            preencherContato(evento.target.value)
            informarErro(null)
          }}
          aria-invalid={erro === "contato" || undefined}
          aria-describedby={erro === "contato" ? "inscricao-erro" : undefined}
          readOnly={pendente}
          required
        />
        {erro && (
          <p role="alert" id="inscricao-erro" className={estilos.erro}>
            {erro === "envio" ? "Não foi possível confirmar sua inscrição. Tente enviar novamente."
              : email ? "Informe um e-mail válido, por exemplo voce@exemplo.com."
              : "Informe um WhatsApp com DDD, por exemplo (11) 99999-0000."}
          </p>
        )}
        <Button type="submit" className={estilos.acaoDialogo} disabled={pendente} aria-busy={pendente || undefined}>
          {pendente ? <>{rotuloPendente} <IndicadorEspera /></> : plano === "Free" ? "Solicitar acesso" : "Entrar na fila"}
        </Button>
        <span className="sr-only" role="status">{pendente ? rotuloPendente : ""}</span>
      </form>
    </>
  )
}
