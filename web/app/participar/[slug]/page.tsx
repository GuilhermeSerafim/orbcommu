import { notFound } from "next/navigation"
import { cache } from "react"
import { EntradaLayout } from "@/components/comunidade"
import { obterLinkUnico } from "@/lib/configuracao-formulario"
import { metadadosFormulario } from "@/lib/compartilhar-formulario"
import { buscarFilaPublica, linkDeParticipacao } from "@/lib/filas-publicas"
import Formulario from "../../formulario"

type Props = { params: Promise<{ slug: string }> }

export const dynamic = "force-dynamic"

const carregar = cache(async (slug: string) => {
  const fila = buscarFilaPublica(slug)
  if (!fila) notFound()
  const pagina = await obterLinkUnico(slug)
  return { fila, pagina, titulo: pagina.titulo ?? fila.titulo }
})

export async function generateMetadata({ params }: Props) {
  const { fila, pagina, titulo } = await carregar((await params).slug)
  return metadadosFormulario(linkDeParticipacao(fila), titulo, pagina.descricao ?? fila.cartaz.categoria, pagina.capa)
}

export default async function Participar({ params }: Props) {
  const { fila, pagina, titulo } = await carregar((await params).slug)
  const capa = pagina.capa ? { src: "data:image/webp;base64," + pagina.capa.toString("base64"), alt: "Capa de " + titulo } : undefined
  return <EntradaLayout fila={fila} cor={pagina.cor} capa={capa}>
    <Formulario regras={pagina.campos} descricao={pagina.descricao}
      fila={{ slug: fila.slug, titulo, destino: fila.destino }} />
  </EntradaLayout>
}
