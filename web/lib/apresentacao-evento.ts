import "server-only"
import { createHash } from "node:crypto"
import sharp from "sharp"
import type { Apresentacao } from "./divulgacoes"
import { normalizarCor } from "./cor-evento"
import { camposConfiguraveis, regrasValidas } from "./campos"
import { diaValido } from "./periodo-divulgacao"

export function versaoCapa(capa: Buffer) {
  return createHash("sha256").update(capa).digest("hex").slice(0, 16)
}

export async function lerApresentacao(form: FormData): Promise<Apresentacao | string> {
  const descricao = String(form.get("descricao") ?? "").trim() || null
  const dataEvento = String(form.get("dataEvento") ?? "") || null
  if (descricao && descricao.length > 400) return "Use até 400 caracteres na descrição."
  if (dataEvento && !diaValido(dataEvento)) return "Confira a data do evento."
  const arquivo = form.get("capa")
  const dados: Apresentacao = { descricao, dataEvento }
  if (camposConfiguraveis.some(campo => form.has("regra-" + campo))) {
    const campos = Object.fromEntries(camposConfiguraveis.map(campo => [campo, form.get("regra-" + campo)]))
    if (!regrasValidas(campos)) return "Confira os campos do formulário."
    dados.campos = campos
  }
  if (form.has("cor")) {
    const valor = String(form.get("cor")).trim()
    dados.cor = normalizarCor(valor)
    if (valor && !dados.cor) return "Use seis dígitos hexadecimais, como #007966."
  }
  if (form.get("removerCapa") === "on") dados.capa = null
  if (arquivo instanceof File && arquivo.size) {
    if (arquivo.size > 800000) return "Envie uma imagem de até 800 KB."
    try {
      const imagem = sharp(Buffer.from(await arquivo.arrayBuffer()), { limitInputPixels: 20000000 })
      const { format } = await imagem.metadata()
      if (!["jpeg", "png", "webp"].includes(format)) return "Use uma imagem JPEG, PNG ou WebP."
      dados.capa = await imagem.rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 }).toBuffer()
      if (dados.capa.length > 512000) return "Escolha uma imagem de menor resolução."
    } catch {
      return "Não foi possível abrir essa imagem. Use JPEG, PNG ou WebP."
    }
  }
  return dados
}
