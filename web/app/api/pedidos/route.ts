import { COMUNIDADE, registrarPedido } from "../../../lib/pedidos"
import { obterRegras } from "../../../lib/configuracao-formulario"
import { receberPedido } from "../../../lib/receber"

export function POST(requisicao: Request) {
  return receberPedido(requisicao, registrarPedido, () => obterRegras(COMUNIDADE))
}
