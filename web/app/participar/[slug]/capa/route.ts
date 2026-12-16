import { respostaCapa } from "@/lib/compartilhar-formulario"
import { obterLinkUnico } from "@/lib/configuracao-formulario"
import { buscarFilaPublica } from "@/lib/filas-publicas"

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!buscarFilaPublica(slug)) return new Response(null, { status: 404 })
  return respostaCapa(request, (await obterLinkUnico(slug)).capa)
}
