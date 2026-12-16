"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { IndicadorEspera } from "@/components/ui/indicador-espera"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { ErrosEntrada } from "../lib/entrada"
import { atuacoes, rotulos, situacoesProfissionais, versaoCampos, type Campo, type Regras } from "@/lib/campos"
import type { FilaPublica } from "@/lib/filas-publicas"

const rotuloPendente = "Enviando pedido…"

export default function Formulario({ fila, divulgacao, descricao, regras: iniciais }: Readonly<{
  fila: Pick<FilaPublica, "slug" | "titulo" | "destino">; divulgacao?: string; descricao?: string | null; regras: Regras
}>) {
  const [regras, setRegras] = useState(iniciais)
  const [atualizado, setAtualizado] = useState(false)
  const [campos, setCampos] = useState<ErrosEntrada>({})
  const [pronto, setPronto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [recebido, setRecebido] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [encerrada, setEncerrada] = useState(false)
  const titulo = useRef<HTMLHeadingElement>(null)

  useEffect(() => { setPronto(true) }, [])
  useEffect(() => { if (recebido || encerrada) titulo.current?.focus() }, [recebido, encerrada])

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return
    const form = evento.currentTarget
    const dados = new FormData(form)
    const pedido = { ...Object.fromEntries(dados), situacoes: dados.getAll("situacoes") }
    setAtualizado(false)
    setFalhou(false)
    setCampos({})
    setEnviando(true)
    try {
      const endpoint = new URL(`/api/pedidos/${fila.slug}`, window.location.origin)
      if (divulgacao) endpoint.searchParams.set("edicao", divulgacao)
      for (const origem of new URLSearchParams(window.location.search).getAll("origem")) {
        endpoint.searchParams.append("origem", origem)
      }
      const resposta = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Formulario": versaoCampos(regras) },
        body: JSON.stringify(pedido),
      })
      const resultado = await resposta.json()
      if (divulgacao && resposta.status === 410) {
        setEncerrada(true)
      } else if (resposta.status === 409 && resultado.erro === "formulario_alterado") {
        setRegras(resultado.regras)
        setAtualizado(true)
      } else if (resposta.status === 422) {
        setCampos(resultado.campos)
        const primeiro = Object.keys(resultado.campos)[0]
        form.querySelector<HTMLElement>(`[name="${primeiro}"]`)?.focus()
      } else if (resposta.ok && resultado.recebido === true) {
        setRecebido(true)
      } else {
        setFalhou(true)
      }
    } catch {
      setFalhou(true)
    } finally {
      setEnviando(false)
    }
  }

  if (encerrada) return <section className="formulario-area recibo">
    <h1 ref={titulo} tabIndex={-1}>Divulgação encerrada</h1>
    <p className="introducao">O período terminou antes do envio deste pedido.</p>
  </section>

  if (recebido) return <section className="formulario-area recibo">
    <div className="secao-simbolo"><Check aria-hidden="true" size={25} /></div>
    <h1 ref={titulo} tabIndex={-1}>Recebemos seu pedido para entrar {fila.destino}.</h1>
    <p className="introducao">Se seu pedido for aprovado, a equipe vai chamar você pelo WhatsApp quando chegar a sua vez.</p>
  </section>

  function atributos(campo: Campo) {
    return { id: campo, name: campo, required: regras[campo] === "obrigatorio",
      "aria-invalid": !!campos[campo], "aria-describedby": campos[campo] ? "erro-" + campo : undefined }
  }
  function rotulo(campo: Campo) {
    return <div className="rotulo-opcional">
      <Label htmlFor={campo}>{campo === "motivacao" ? `O que você busca ${fila.destino}?` : rotulos[campo]}</Label>
      {regras[campo] === "opcional" && <small>Opcional</small>}
    </div>
  }
  function erro(campo: Campo) {
    return campos[campo] && <small id={"erro-" + campo} role="alert">{campos[campo]}</small>
  }

  return <section className="formulario-area">
    <h1>{fila.titulo}</h1>
    {descricao && <p className="descricao-evento">{descricao}</p>}
    <p className="introducao">{divulgacao ? `Peça entrada ${fila.destino}. O envio não garante vaga no evento.` : "A equipe analisa seu pedido e, se aprovado, chama você pelo WhatsApp."}</p>
    <form method="post" className="formulario formulario-entrada" noValidate onSubmit={enviar}>
      <noscript><p>Ative o JavaScript no navegador e recarregue esta página para enviar seu pedido.</p></noscript>
      <div className="campo">
        <Label htmlFor="nome">Nome completo</Label>
        <Input id="nome" name="nome" maxLength={150} placeholder="Nome e sobrenome" autoComplete="name" required aria-invalid={!!campos.nome} aria-describedby={campos.nome ? "erro-nome" : undefined} />
        {campos.nome && <small id="erro-nome" role="alert">{campos.nome}</small>}
      </div>
      <div className="campo">
        <Label htmlFor="telefone">WhatsApp com DDD</Label>
        <Input id="telefone" name="telefone" type="tel" autoComplete="tel" placeholder="(11) 99999-9999" required aria-invalid={!!campos.telefone} aria-describedby={campos.telefone ? "erro-telefone" : undefined} />
        {campos.telefone && <small id="erro-telefone" role="alert">{campos.telefone}</small>}
      </div>
      {regras.linkedin !== "oculto" && <div className="campo">
        {rotulo("linkedin")}
        <Input {...atributos("linkedin")} placeholder="linkedin.com/in/seu-nome" inputMode="url" autoCapitalize="none" spellCheck={false} />
        {erro("linkedin")}
      </div>}
      {regras.situacoes !== "oculto" && <fieldset className="campo situacoes-profissionais" aria-describedby="dica-situacoes">
        <legend>Situação profissional{regras.situacoes === "opcional" && " (opcional)"}</legend>
        <small id="dica-situacoes">Você pode marcar mais de uma opção.</small>
        <div>{situacoesProfissionais.map(opcao => <label key={opcao}>
          <input type="checkbox" name="situacoes" value={opcao} aria-invalid={!!campos.situacoes}
            aria-describedby={campos.situacoes ? "erro-situacoes" : undefined} />
          {opcao}
        </label>)}</div>
        {erro("situacoes")}
      </fieldset>}
      {regras.atuacao !== "oculto" && <div className="campo">
        {rotulo("atuacao")}
        <select {...atributos("atuacao")} data-slot="input" defaultValue="">
          <option value="">Selecione sua atuação</option>
          {atuacoes.map(opcao => <option key={opcao}>{opcao}</option>)}
        </select>
        {erro("atuacao")}
      </div>}
      {regras.instagram !== "oculto" && <div className="campo">
        {rotulo("instagram")}
        <Input {...atributos("instagram")} placeholder="@seu.perfil" autoCapitalize="none" spellCheck={false} />
        {erro("instagram")}
      </div>}
      {regras.motivacao !== "oculto" && <div className="campo">
        {rotulo("motivacao")}
        <Textarea {...atributos("motivacao")} maxLength={1000} rows={2} placeholder="Conte um pouco sobre o seu interesse" />
        {erro("motivacao")}
      </div>}
      {atualizado && <p className="aviso-erro" role="alert">A equipe atualizou os campos. Confira suas respostas e envie novamente.</p>}
      {falhou && <p className="aviso-erro" role="alert">Não foi possível guardar seu pedido. Tente enviar novamente.</p>}
      <Button type="submit" className="acao-principal" disabled={!pronto || enviando} aria-busy={enviando || undefined}>
        {enviando ? <>{rotuloPendente} <IndicadorEspera /></> : <>Enviar pedido <ArrowRight aria-hidden="true" /></>}
      </Button>
      <span className="sr-only" role="status">{enviando ? rotuloPendente : ""}</span>
    </form>
  </section>
}
