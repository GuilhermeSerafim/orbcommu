import { randomUUID } from "node:crypto"
import { afterAll, expect, it, vi } from "vitest"
import { salvarRegras, obterRegras, obterLinkUnico, obterRegrasEdicao } from "../../lib/configuracao-formulario"
import { getPool } from "../../lib/db"
import { banco } from "../support/banco"
import { registrarPedidoNaFila } from "../../lib/pedidos"
import { listarPedidos } from "../../lib/fila"
import { criarDivulgacao, editarApresentacao, obterDivulgacao, encerrarDivulgacao, registrarPedidoDaDivulgacao } from "../../lib/divulgacoes"
import { receberPedido } from "../../lib/receber"
import { hojeEmSaoPaulo } from "../../lib/periodo-divulgacao"
import { regrasBasicas } from "../../lib/campos"

vi.mock("server-only", () => ({}))
const comunidade = randomUUID()
const operador = { tipo: "operador", perfil: "operacao", usuarioId: randomUUID(), comunidade } as const

afterAll(async () => {
  await banco.query("delete from orbcommu.pedidos where comunidade=$1", [comunidade])
  await banco.query("delete from orbcommu.divulgacoes where comunidade=$1", [comunidade])
  await banco.query("delete from orbcommu.formularios where comunidade=$1", [comunidade])
  await Promise.all([banco.end(), getPool().end()])
})

it("cada divulgação conserva os campos de criação e edita só o próprio formulário", async () => {
  const a = randomUUID(), b = randomUUID()
  const dia = hojeEmSaoPaulo()
  const base = { ...regrasBasicas, instagram: "opcional" } as const
  const oficina = { ...base, linkedin: "obrigatorio" } as const
  await salvarRegras(operador, base)
  await criarDivulgacao(comunidade, a, "Oficina", dia, dia)
  await criarDivulgacao(comunidade, b, "Encontro", dia, dia)
  await salvarRegras(operador, regrasBasicas)
  expect((await obterDivulgacao(comunidade, a))?.campos).toEqual(base)
  const dados = { descricao: "Só da oficina", dataEvento: null, campos: oficina }
  expect(await editarApresentacao("outra", a, dados)).toBe(false)
  expect(await editarApresentacao(comunidade, a, dados)).toBe(true)
  expect((await obterDivulgacao(comunidade, a))?.campos).toEqual(oficina)
  expect((await obterDivulgacao(comunidade, b))?.campos).toEqual(base)
  expect(await obterRegrasEdicao(comunidade, a)).toEqual(oficina)
  expect(await obterRegrasEdicao("outra", a)).toBeNull()
  expect(await obterRegras(comunidade)).toEqual(regrasBasicas)
  await encerrarDivulgacao(comunidade, a)
  expect(await editarApresentacao(comunidade, a, { ...dados, campos: base })).toBe(false)
  expect((await obterDivulgacao(comunidade, a))?.campos).toEqual(oficina)
})

it.each([
  { fim: "manual", formulario: "incompleto" },
  { fim: "por prazo", formulario: "desatualizado" },
])("prioriza o encerramento $fim ao enviar um formulário $formulario", async ({ fim, formulario }) => {
  const id = randomUUID()
  const dia = hojeEmSaoPaulo()
  await criarDivulgacao(comunidade, id, "Oficina", dia, dia, {
    descricao: null, dataEvento: null, campos: { ...regrasBasicas, instagram: "obrigatorio" },
  })
  if (fim === "manual") {
    await encerrarDivulgacao(comunidade, id)
  } else {
    await banco.query("update orbcommu.divulgacoes set inicio = inicio - interval '1 day', fim = inicio where id = $1", [id])
  }
  const pedido = new Request("http://localhost/api/pedidos/" + comunidade + "?edicao=" + id, {
    method: "POST",
    headers: formulario === "desatualizado" ? { "X-Formulario": "anterior" } : {},
    body: JSON.stringify({ nome: "Bruno", telefone: "11900000000",
      instagram: formulario === "desatualizado" ? "@bruno.teste" : undefined }),
  })
  const resposta = await receberPedido(pedido,
    dados => registrarPedidoDaDivulgacao(comunidade, id, dados),
    () => obterRegrasEdicao(comunidade, id))
  expect(resposta.status).toBe(410)
  expect(await resposta.json()).toEqual({ erro: "encerrada" })
  expect((await banco.query("select 1 from orbcommu.pedidos where divulgacao_id = $1", [id])).rowCount).toBe(0)
})

it("mantém a apresentação e as regras do link único independentes da divulgação", async () => {
  const id = randomUUID()
  const dia = hojeEmSaoPaulo()
  const pagina = { titulo: "Comunidade", descricao: "Permanentemente aberta", cor: "#007966", capa: Buffer.from("capa") }
  const campos = { ...regrasBasicas, situacoes: "opcional" } as const
  await criarDivulgacao(comunidade, id, "Evento", dia, dia)
  expect(await salvarRegras(operador, campos, pagina)).toBe(true)
  expect(await obterLinkUnico(comunidade)).toMatchObject({ ...pagina, campos })
  await salvarRegras(operador, regrasBasicas, { ...pagina, capa: undefined })
  expect((await obterLinkUnico(comunidade)).capa).toEqual(pagina.capa)
  expect(await obterDivulgacao(comunidade, id)).toMatchObject({ capa: null, descricao: null, cor: null })
  await salvarRegras(operador, regrasBasicas, { ...pagina, capa: null, cor: null })
  expect(await obterLinkUnico(comunidade)).toMatchObject({ capa: null, cor: null })
})

it("restringe alterações à operação e à comunidade da conta", async () => {
  const regras = await obterRegras(comunidade)
  const novos = { ...regras, instagram: "obrigatorio", atuacao: "opcional" }
  expect(await salvarRegras({ ...operador, perfil: "leitura" }, novos)).toBe(false)
  expect(await salvarRegras(operador, { ...novos, linkedin: "xx" })).toBe(false)
  expect(await obterRegras(comunidade)).toEqual(regras)
  expect(await salvarRegras(operador, novos)).toBe(true)
  expect(await obterRegras(comunidade)).toEqual(novos)
  expect(await obterRegras(randomUUID())).toEqual(regras)
  const { rows } = await banco.query(`select has_table_privilege(papel, 'orbcommu.formularios', 'UPDATE') as permitido
    from unnest(array['anon','authenticated']) papel`)
  expect(rows.every(linha => !linha.permitido)).toBe(true)
})

it("exibe o perfil original e preserva pedidos antigos sem perfil", async () => {
  const antigo = { nome: "Pessoa A", telefone: "5511900000010", motivacao: "Aprender" }
  const novo = { ...antigo, nome: "Pessoa B", telefone: "5511900000011", perfil: { situacoes: ["Empregado", "Estudante"] } }
  await registrarPedidoNaFila(comunidade, "Link geral", antigo)
  await registrarPedidoNaFila(comunidade, "Link geral", novo)
  await registrarPedidoNaFila(comunidade, "Outra", { ...novo, perfil: { situacoes: ["Desempregado"] } })
  const filtro = { busca: "", pagina: 1, tamanho: 5, situacao: "Todos" } as const
  const fila = await listarPedidos(operador, filtro)
  expect(fila.itens).toMatchObject([{ ...antigo, perfil: null }, { ...novo, origem: "Link geral" }])
  expect((await listarPedidos({ ...operador, comunidade: randomUUID() }, filtro)).total).toBe(0)
})
