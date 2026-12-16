import "server-only"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { metadadosDeCompartilhamento } from "./compartilhamento"
import { meetUpTechSP } from "./filas-publicas"
import sharp from "sharp"
import { versaoCapa } from "./apresentacao-evento"

export async function metadadosFormulario(caminho: string, title: string, description: string,
  capa?: Buffer | null): Promise<Metadata> {
  const base = metadadosDeCompartilhamento({ caminho, titulo: title + " · OrbCommu", descricao: description, imagem: meetUpTechSP.imagemDePrevia })
  if (!capa) return base
  const host = (await headers()).get("host") ?? ""
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
  const publico = host === "orbcommu.vercel.app" || host === "orbcommu.onrender.com"
  const origem = local ? "http://" + host : publico ? "https://" + host
    : process.env.NEXT_PUBLIC_SITE_URL || "https://" + (process.env.VERCEL_URL || "orbcommu.vercel.app")
  const imagem = caminho + "/capa?v=" + versaoCapa(capa)
  const images = [new URL(imagem, origem).href]
  return {
    ...base,
    openGraph: { ...base.openGraph, images, type: "website" },
    twitter: { ...base.twitter, images, card: "summary_large_image" },
  }
}

// Buscar a imagem de compartilhamento não registra uma abertura da divulgação.
export async function respostaCapa(request: Request, capa?: Buffer | null) {
  if (!capa || new URL(request.url).searchParams.get("v") !== versaoCapa(capa)) {
    return new Response(null, { status: 404 })
  }
  const imagem = await sharp(capa).flatten({ background: "#f7f6fb" }).jpeg({ quality: 85 }).toBuffer()
  return new Response(new Uint8Array(imagem), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=300" },
  })
}
