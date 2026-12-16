"use client"

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { ChevronDown, ImagePlus, Pencil, RotateCcw, QrCode } from "lucide-react"
import { CartazComunidade } from "@/components/comunidade"
import { IndicadorEspera } from "@/components/ui/indicador-espera"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { meetUpTechSP } from "@/lib/filas-publicas"
import { estiloEvento, normalizarCor } from "@/lib/cor-evento"
import { CorDivulgacao } from "./cor-divulgacao"
import { mostrarDia } from "@/lib/periodo-divulgacao"
import { editar } from "./acoes"
import { prepararCapa } from "./preparar-capa"
import type { Regras } from "@/lib/campos"
import EditorCampos from "../formulario/editor"
import "../formulario/formulario.css"

type Dados = { nome: string; descricao?: string | null; dataEvento?: string | null; capa?: string; cor?: string | null; regras: Regras }

export function FormularioEvento({ nome, descricao, dataEvento, capa, cor, regras, children, salvar, unico = false, somenteLeitura = false }: Dados & {
  children?: ReactNode
  unico?: boolean
  somenteLeitura?: boolean
  salvar: (dados: FormData) => Promise<string | null>
}) {
  const [tituloLink, setTituloLink] = useState(nome)
  const [dia, setDia] = useState(dataEvento ?? "")
  const [texto, setTexto] = useState(descricao ?? "")
  const [codigo, setCodigo] = useState(cor ?? "")
  const destaque = normalizarCor(codigo)
  // undefined mantém a capa salva. null é uma escolha explícita pela arte da comunidade.
  const [arquivo, setArquivo] = useState<File | null>()
  const [blob, setBlob] = useState<string>()
  const [processando, setProcessando] = useState(false)
  const [pendente, iniciar] = useTransition()
  const [erro, setErro] = useState("")
  const [sucesso, setSucesso] = useState(false)
  const seletor = useRef<HTMLInputElement>(null)
  const criando = !!children
  const imagem = arquivo === undefined ? capa : arquivo ? blob : undefined
  const titulo = unico ? tituloLink.trim() || "Título do formulário" : nome.trim() || "Nome do evento"
  const bloqueado = pendente || somenteLeitura

  useEffect(() => {
    if (!arquivo) return
    const url = URL.createObjectURL(arquivo)
    setBlob(url)
    return () => URL.revokeObjectURL(url)
  }, [arquivo])

  function limparAvisos() {
    setErro("")
    setSucesso(false)
  }

  async function selecionar(foto: File) {
    setProcessando(true)
    try {
      setArquivo(await prepararCapa(foto))
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Escolha outra imagem.")
    } finally {
      setProcessando(false)
    }
  }

  return <form className="criar-divulgacao" onChange={limparAvisos} onSubmit={evento => {
    evento.preventDefault()
    if (bloqueado || processando) return
    const dados = new FormData(evento.currentTarget)
    if (codigo.trim() && !destaque) {
      setErro("Use seis dígitos hexadecimais, como #007966.")
      evento.currentTarget.querySelector<HTMLInputElement>('[name="cor"]')?.focus()
      return
    }
    if (arquivo) dados.set("capa", arquivo)
    else if (arquivo === null) dados.set("removerCapa", "on")
    limparAvisos()
    iniciar(async () => {
      try {
        const mensagem = await salvar(dados)
        if (mensagem) setErro(mensagem)
        else if (!criando) {
          setArquivo(undefined)
          setCodigo(destaque ?? "")
          setSucesso(true)
        }
      } catch { setErro("Não foi possível salvar o formulário. Tente novamente.") }
    })
  }}>
    <fieldset className="campos-evento" disabled={bloqueado}>
      {children}
      {unico ? <div className="campo">
        <Label htmlFor="titulo-link">Título do formulário</Label>
        <Input id="titulo-link" name="titulo" required maxLength={100} value={tituloLink}
          onChange={e => setTituloLink(e.target.value)} />
      </div> : <div className="campo">
        <div className="rotulo-opcional"><Label htmlFor="data-evento">Data do evento</Label><small>Opcional</small></div>
        <Input id="data-evento" name="dataEvento" type="date" value={dia} onChange={e => setDia(e.target.value)} />
      </div>}
      <div className="campo">
        <div className="rotulo-opcional"><Label htmlFor="descricao">{unico ? "Descrição da comunidade" : "Descrição do evento"}</Label><small>Opcional</small></div>
        <Textarea id="descricao" name="descricao" maxLength={400} value={texto} onChange={e => setTexto(e.target.value)}
          placeholder={unico ? "Conte quem participa da comunidade e o que vocês fazem." : "Conte o que vai acontecer, o horário e o local."} />
      </div>
      <CorDivulgacao valor={codigo} escolher={valor => { limparAvisos(); setCodigo(valor) }} />
    </fieldset>
    <section className="previa-divulgacao" aria-labelledby="titulo-previa">
      <h2 id="titulo-previa">{unico ? "Prévia do link único" : "Prévia da divulgação"}</h2>
      <div className="amostra-evento" data-cor-evento={destaque ?? undefined} style={estiloEvento(destaque)}>
        {imagem ? <img className="foto-previa" src={imagem} alt={"Capa de " + titulo} />
          : <CartazComunidade cartaz={meetUpTechSP.cartaz} />}
        <div className="texto-previa">
          <p className="nome-evento">Meet Up Tech SP{dia && <> · <time dateTime={dia}>{mostrarDia(dia)}</time></>}</p>
          <strong>{titulo}</strong>
          {texto.trim() && <p className="descricao-evento">{texto.trim()}</p>}
        </div>
      </div>
      {!somenteLeitura && <><div className="acoes-capa">
        <input type="file" hidden id="capa" ref={seletor} accept="image/jpeg,image/png,image/webp"
          aria-label="Imagem de capa" onChange={e => {
            const foto = e.target.files?.[0]
            e.target.value = ""
            if (foto) void selecionar(foto)
          }} />
        <Button type="button" variant="outline" disabled={pendente || processando} aria-describedby="dica-capa"
          onClick={() => seletor.current?.click()}>
          <ImagePlus aria-hidden />{processando ? "Preparando…" : imagem ? "Trocar capa" : "Escolher capa"}
        </Button>
        {imagem && <Button type="button" variant="ghost" disabled={pendente || processando}
          onClick={() => { limparAvisos(); setArquivo(null) }}>
          <RotateCcw aria-hidden /> Usar capa da comunidade
        </Button>}
        {arquivo !== undefined && capa && <Button type="button" variant="ghost" disabled={pendente || processando}
          onClick={() => { limparAvisos(); setArquivo(undefined) }}>Desfazer troca</Button>}
      </div>
      <small id="dica-capa">Foto ou arte em JPEG, PNG ou WebP de até 10 MB.</small></>}
    </section>
    <EditorCampos iniciais={regras} unico={unico} disabled={bloqueado} />
    <div className="rodape-divulgacao">
      {somenteLeitura ? <p>Seu acesso permite apenas consultar.</p> : <>
      <p>{unico ? "O endereço do link único continua o mesmo." : "O link e o QR levam à fila da comunidade. Os pedidos recebidos permanecem na fila."}</p>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}
      <Button type="submit" disabled={pendente || processando} aria-busy={pendente || undefined}>
        {pendente ? <>{criando ? "Gerando…" : "Salvando…"} <IndicadorEspera /></>
          : criando ? <><QrCode aria-hidden />Gerar link e QR</> : unico ? "Salvar alterações" : "Salvar apresentação"}
      </Button>
      {sucesso && <p role="status">{unico ? "Alterações salvas no link único." : "Página atualizada. O link e o QR continuam os mesmos."}</p>}
      </>}
    </div>
  </form>
}

export function EditarEvento({ id, ...dados }: Dados & { id: string }) {
  return <details className="editar-evento">
    <summary><Pencil size={16} aria-hidden /> Personalizar página do evento <ChevronDown size={18} aria-hidden /></summary>
    <FormularioEvento {...dados} salvar={form => editar(id, form)} />
  </details>
}
