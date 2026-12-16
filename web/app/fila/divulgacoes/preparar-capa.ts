const tipos = ["image/jpeg", "image/png", "image/webp"]
const limiteEnvio = 800_000

// A versão original fica no aparelho quando a foto ultrapassa o limite do servidor.
export async function prepararCapa(arquivo: File): Promise<File> {
  if (!tipos.includes(arquivo.type)) throw new Error("Use uma imagem JPEG, PNG ou WebP.")
  if (arquivo.size > 10_000_000) throw new Error("Escolha uma imagem de até 10 MB.")

  const url = URL.createObjectURL(arquivo)
  try {
    const foto = new Image()
    foto.src = url
    await foto.decode()
    const largura = foto.naturalWidth
    const altura = foto.naturalHeight
    if (arquivo.size <= limiteEnvio && largura * altura <= 20_000_000) return arquivo

    const canvas = document.createElement("canvas")
    const proporcao = Math.min(1, 1200 / Math.max(largura, altura))
    canvas.width = Math.max(1, Math.round(largura * proporcao))
    canvas.height = Math.max(1, Math.round(altura * proporcao))
    const contexto = canvas.getContext("2d")
    if (!contexto) throw new Error()
    contexto.drawImage(foto, 0, 0, canvas.width, canvas.height)
    for (const qualidade of [0.88, 0.72, 0.56]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", qualidade))
      if (blob && blob.size <= limiteEnvio) return new File([blob], "capa.webp", { type: blob.type })
    }
  } catch {
    throw new Error("Não foi possível abrir a imagem. Escolha outra foto ou arte.")
  } finally {
    URL.revokeObjectURL(url)
  }
  throw new Error("A imagem ainda ficou muito grande. Tente uma resolução menor.")
}
