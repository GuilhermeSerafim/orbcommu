import { respostaCapa } from "@/lib/compartilhar-formulario"
import { obterDivulgacao } from "@/lib/divulgacoes"
import { buscarFilaPublica } from "@/lib/filas-publicas"

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; edicao: string }> }) {
  const { slug, edicao } = await params
  if (!buscarFilaPublica(slug)) return new Response(null, { status: 404 })
  return respostaCapa(request, (await obterDivulgacao(slug, edicao))?.capa)
}
