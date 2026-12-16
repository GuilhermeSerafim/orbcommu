import type { CSSProperties } from "react"

export function normalizarCor(valor: string) {
  const hex = valor.trim().replace(/^#/, "")
  return /^[0-9a-f]{6}$/i.test(hex) ? "#" + hex.toLowerCase() : null
}

// Compara o contraste de preto e branco com a luminância relativa da cor sRGB.
export function corDoTexto(cor: string) {
  function canal(indice: number) {
    const valor = parseInt(cor.slice(indice, indice + 2), 16) / 255
    return valor <= 0.04045 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
  }
  const luminancia = 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
  return (luminancia + 0.05) / 0.05 > 1.05 / (luminancia + 0.05) ? "#000000" : "#ffffff"
}

export function estiloEvento(cor?: string | null) {
  if (!cor) return undefined
  return { "--cor-evento": cor, "--texto-evento": corDoTexto(cor) } as CSSProperties
}
