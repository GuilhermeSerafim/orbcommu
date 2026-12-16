"use server"

import { obterAcesso } from "@/lib/acesso"
import { criarDivulgacao, editarApresentacao, encerrarDivulgacao } from "@/lib/divulgacoes"
import { lerApresentacao } from "@/lib/apresentacao-evento"
import { diaValido, hojeEmSaoPaulo, uuidValido } from "@/lib/periodo-divulgacao"
import { revalidatePath } from "next/cache"

export async function criar(id: string, nome: string, inicio: string, fim: string, form: FormData) {
  const acesso = await obterAcesso()
  if (acesso.tipo !== "operador" || acesso.perfil !== "operacao") return "Seu acesso permite apenas consultar."
  if (typeof nome !== "string" || !nome.trim() || nome.trim().length > 100) return "Informe um nome de até 100 caracteres."
  if (!uuidValido(id) || !diaValido(inicio) || !diaValido(fim) || inicio < hojeEmSaoPaulo() || fim < inicio)
    return "Escolha um período a partir de hoje."
  try {
    const dados = await lerApresentacao(form)
    if (typeof dados === "string") return dados
    if (!await criarDivulgacao(acesso.comunidade, id, nome.trim(), inicio, fim, dados)) return "Confira o período e tente novamente."
  } catch { return "Não foi possível gerar a divulgação. Tente novamente." }
  revalidatePath("/fila/divulgacoes")
  return null
}

export async function editar(id: string, form: FormData) {
  const acesso = await obterAcesso()
  if (acesso.tipo !== "operador" || acesso.perfil !== "operacao") return "Seu acesso permite apenas consultar."
  if (!uuidValido(id)) return "Divulgação inválida."
  const dados = await lerApresentacao(form)
  if (typeof dados === "string") return dados
  if (!await editarApresentacao(acesso.comunidade, id, dados)) return "Esta divulgação não está mais disponível para edição."
  revalidatePath(`/fila/divulgacoes/${id}`)
  return null
}

export async function encerrar(id: string) {
  const acesso = await obterAcesso()
  if (acesso.tipo !== "operador" || acesso.perfil !== "operacao") return false
  try {
    if (!await encerrarDivulgacao(acesso.comunidade, id)) return false
  } catch { return false }
  revalidatePath("/fila/divulgacoes")
  revalidatePath(`/fila/divulgacoes/${id}`)
  return true
}
