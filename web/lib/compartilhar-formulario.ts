import "server-only"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { metadadosDeCompartilhamento } from "./compartilhamento"
import { meetUpTechSP } from "./filas-publicas"
import sharp from "sharp"
import { versaoCapa } from "./apresentacao-evento"

function origemDaCapa(cabecalhos: Headers) {
  const host = cabecalhos.get("host") ?? ""
  if (host === "orbcommu.vercel.app" || host === "orbcommu.onrender.com") return "https://" + host

  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
  if (local && !process.env.VERCEL && !process.env.RENDER) {
    const protocolo = cabecalhos.get("x-forwarded-proto") === "http" ? "http" : "https"
    return protocolo + "://" + host
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL
  if (site?.startsWith("https://")) return site
  return "https://" + (process.env.VERCEL_URL || "orbcommu.vercel.app")
}

export async function metadadosFormulario(caminho: string, title: string, description: string,
  capa?: Buffer | null): Promise<Metadata> {
  const base = metadadosDeCompartilhamento({ caminho, titulo: title + " · OrbCommu", descricao: description, imagem: meetUpTechSP.imagemDePrevia })
  if (!capa) return base
  const origem = origemDaCapa(await headers())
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
