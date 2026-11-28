import { normalizarTelefone } from "./entrada"

const interesses = ["demonstracao", "edicao", "free", "pro", "premium"] as const

export type Inscricao = {
  canal: "email" | "whatsapp"
  contato: string
  interesse: (typeof interesses)[number]
}

function normalizarEmail(valor: string): string | null {
  if (/\p{Cc}/u.test(valor)) return null
  const email = valor.trim().toLowerCase()
  if (email.length > 254 || /\s/.test(email)) return null

  const partes = email.split("@")
  const [local, dominio] = partes
  const atomoLocal = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/
  if (partes.length !== 2 || local.length > 64 || !local.split(".").every(atomo => atomoLocal.test(atomo))) return null

  const rotulos = dominio.split(".")
  const rotuloDns = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
  return rotulos.length >= 2 && rotulos.every(rotulo => rotuloDns.test(rotulo)) ? email : null
}

export function validarInscricao(raw: unknown): Inscricao | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const entrada = raw as Record<string, unknown>
  const { canal, contato } = entrada
  if (canal !== "email" && canal !== "whatsapp") return null
  const interesse = interesses.find(opcao => opcao === entrada.interesse)
  if (!interesse) return null
  if (typeof contato !== "string") return null

  const normalizado = canal === "email" ? normalizarEmail(contato) : normalizarTelefone(contato)
  return normalizado ? { canal, contato: normalizado, interesse } : null
}

export async function receberInscricao(
  req: Request,
  gravar: (i: Inscricao) => Promise<void>,
): Promise<Response> {
  let entrada: unknown
  try {
    entrada = await req.json()
  } catch {
    return Response.json({ erro: "json_invalido" }, { status: 400 })
  }

  const inscricao = validarInscricao(entrada)
  if (!inscricao) return Response.json({ erro: "inscricao_invalida" }, { status: 422 })

  try {
    await gravar(inscricao)
  } catch {
    return Response.json({ erro: "indisponivel" }, { status: 503 })
  }
  return Response.json({ recebido: true })
}
