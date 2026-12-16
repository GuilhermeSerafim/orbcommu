import { atuacoes, regrasBasicas, situacoesProfissionais, type Campo, type Regras } from "./campos"

export function normalizarTelefone(valor: string): string | null {
  const texto = valor.trim()
  if (!/^[+\d\s().-]+$/.test(texto)) return null

  let digitos = texto.replace(/\D/g, "")
  if (texto.startsWith("+") || digitos.length > 11) {
    if (!digitos.startsWith("55")) return null
    digitos = digitos.slice(2)
  }

  return /^[1-9][1-9]\d{8,9}$/.test(digitos) ? "55" + digitos : null
}

export type Perfil = { linkedin?: string; situacoes?: string[]; atuacao?: string; instagram?: string }
export type PedidoValido = { nome: string; telefone: string; motivacao: string | null; perfil?: Perfil }
export type ErrosEntrada = Partial<Record<Campo | "nome" | "telefone", string>>

export type ResultadoEntrada =
  | { ok: true; pedido: PedidoValido }
  | { ok: false; campos: ErrosEntrada }

function linkedin(texto: string) {
  const perfil = /^(?:https?:\/\/)?(?:(?:www|[a-z]{2})\.)?linkedin\.com\/in\/([\p{L}\p{N}_-]{1,120})\/?(?:[?#].*)?$/iu.exec(texto)
  return perfil ? "https://www.linkedin.com/in/" + perfil[1] : null
}

function instagram(texto: string) {
  return /^(?:(?:https?:\/\/)?(?:www\.)?instagram\.com\/|@)?([a-z0-9._]{1,30})\/?(?:[?#].*)?$/i.exec(texto)?.[1] ?? null
}

export function validarEntrada(valor: unknown, regras: Regras = regrasBasicas): ResultadoEntrada {
  const entrada = valor !== null && typeof valor === "object" && !Array.isArray(valor)
    ? valor as Record<string, unknown>
    : {}
  const nome = typeof entrada.nome === "string" ? entrada.nome.trim() : ""
  const telefone = typeof entrada.telefone === "string" ? normalizarTelefone(entrada.telefone) : null
  const campos: ErrosEntrada = {}
  if (!nome) campos.nome = "Informe seu nome completo."
  else if (nome.length > 150) campos.nome = "Use até 150 caracteres."
  if (!telefone) campos.telefone = "Informe um WhatsApp com DDD, por exemplo (11) 91234-5678."
  const perfil: Perfil = {}
  function texto(campo: Campo) {
    if (regras[campo] === "oculto") return ""
    const bruto = entrada[campo]
    const resposta = typeof bruto === "string" ? bruto.trim() : ""
    if (bruto != null && typeof bruto !== "string") campos[campo] = "Informe um texto."
    else if (!resposta && regras[campo] === "obrigatorio") campos[campo] = "Preencha este campo."
    return resposta
  }
  const link = texto("linkedin")
  if (link) {
    const url = linkedin(link)
    if (url) perfil.linkedin = url
    else campos.linkedin = "Informe seu perfil, por exemplo linkedin.com/in/seu-nome."
  }
  if (regras.situacoes !== "oculto") {
    const lista = entrada.situacoes ?? []
    if (!Array.isArray(lista) || lista.length > situacoesProfissionais.length || lista.some(v => !situacoesProfissionais.includes(v))) {
      campos.situacoes = "Escolha apenas as opções da lista."
    } else if (lista.length) perfil.situacoes = [...new Set(lista)]
    else if (regras.situacoes === "obrigatorio") campos.situacoes = "Escolha ao menos uma situação profissional."
  }
  const atuacao = texto("atuacao")
  if (atuacao) {
    if (atuacoes.includes(atuacao)) perfil.atuacao = atuacao
    else campos.atuacao = "Escolha uma opção da lista."
  }
  const conta = texto("instagram")
  if (conta) {
    const usuario = instagram(conta)
    if (usuario) perfil.instagram = usuario
    else campos.instagram = "Informe seu @ ou o link do perfil no Instagram."
  }
  const motivacao = texto("motivacao") || null
  if (motivacao && motivacao.length > 1000) campos.motivacao = "Use até 1.000 caracteres."
  if (!telefone || Object.keys(campos).length) return { ok: false, campos }

  const pedido: PedidoValido = { nome, telefone, motivacao }
  if (Object.keys(perfil).length) pedido.perfil = perfil
  return { ok: true, pedido }
}
