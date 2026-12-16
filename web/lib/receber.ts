import { validarEntrada, type PedidoValido } from "./entrada"
import { regrasBasicas, versaoCampos, type Regras } from "./campos"

type RecusaDivulgacao = "encerrada" | "agendada" | "invalida"

function recusarDivulgacao(erro: RecusaDivulgacao) {
  const status = { encerrada: 410, agendada: 409, invalida: 404 }[erro]
  return Response.json({ erro }, { status })
}

export async function receberPedido(
  requisicao: Request,
  gravar: (pedido: PedidoValido) => Promise<void | RecusaDivulgacao>,
  carregar: () => Promise<Regras | "encerrada" | null> = async () => regrasBasicas,
): Promise<Response> {
  let entrada: unknown
  try {
    entrada = await requisicao.json()
  } catch {
    return Response.json({ erro: "json_invalido" }, { status: 400 })
  }
  try {
    const regras = await carregar()
    if (!regras) return recusarDivulgacao("invalida")
    if (regras === "encerrada") return recusarDivulgacao(regras)
    const versao = requisicao.headers.get("X-Formulario")
    if (versao && versao !== versaoCampos(regras)) {
      return Response.json({ erro: "formulario_alterado", regras }, { status: 409 })
    }
    const resultado = validarEntrada(entrada, regras)
    if (!resultado.ok) return Response.json({ campos: resultado.campos }, { status: 422 })
    const estado = await gravar(resultado.pedido)
    if (estado) return recusarDivulgacao(estado)
  } catch {
    return Response.json({ erro: "indisponivel" }, { status: 503 })
  }
  return Response.json({ recebido: true })
}
