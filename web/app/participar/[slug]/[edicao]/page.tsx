import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { metadadosFormulario } from "@/lib/compartilhar-formulario"
import { EntradaLayout } from "@/components/comunidade"
import { obterDivulgacao } from "@/lib/divulgacoes"
import { buscarFilaPublica } from "@/lib/filas-publicas"
import { mostrarDia } from "@/lib/periodo-divulgacao"
import Formulario from "../../../formulario"
import Abertura from "./abertura"

export const dynamic = "force-dynamic"
type Props = Readonly<{ params: Promise<{ slug: string; edicao: string }> }>
const carregar = cache(obterDivulgacao)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, edicao } = await params
  if (!buscarFilaPublica(slug)) notFound()
  const evento = await carregar(slug, edicao)
  if (!evento) notFound()
  const description = ["Meet Up Tech SP", evento.dataEvento && mostrarDia(evento.dataEvento), evento.descricao]
    .filter(Boolean).join(" · ")
  const meta = await metadadosFormulario(`/participar/${slug}/${edicao}`, evento.nome, description, evento.capa)
  return { ...meta, robots: { index: false } }
}

export default async function PaginaDaEdicao({ params }: Props) {
  const { slug, edicao } = await params
  const fila = buscarFilaPublica(slug)
  if (!fila) notFound()
  const campanha = await carregar(slug, edicao)
  if (!campanha) notFound()
  const capa = campanha.capa ? { src: "data:image/webp;base64," + campanha.capa.toString("base64"), alt: "Capa de " + campanha.nome } : undefined
  return <EntradaLayout fila={fila} capa={capa} cor={campanha.cor}>
    <p className="nome-evento">{campanha.estado === "Aberta" ? "Meet Up Tech SP" : campanha.nome}
      {campanha.dataEvento && <> · <time dateTime={campanha.dataEvento}>{mostrarDia(campanha.dataEvento)}</time></>}
    </p>
    {campanha.estado === "Aberta" ? <>
      <Abertura key={edicao} slug={slug} edicao={edicao} />
      <Formulario divulgacao={edicao} descricao={campanha.descricao} regras={campanha.campos}
        fila={{ slug, titulo: campanha.nome, destino: fila.destino }} />
    </> : <section className="formulario-area">
      <h1>{campanha.estado === "Agendada" ? "A divulgação ainda não abriu" : "Divulgação encerrada"}</h1>
      {campanha.estado === "Agendada" && <p className="introducao">Volte em {mostrarDia(campanha.inicio)} para pedir entrada.</p>}
    </section>}
  </EntradaLayout>
}
