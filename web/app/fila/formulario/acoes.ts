"use server"

import { revalidatePath } from "next/cache"
import { obterAcesso } from "@/lib/acesso"
import { lerApresentacao } from "@/lib/apresentacao-evento"
import { salvarRegras } from "@/lib/configuracao-formulario"

export async function salvarLinkUnico(form: FormData) {
  const acesso = await obterAcesso()
  if (acesso.tipo !== "operador" || acesso.perfil !== "operacao") return "Seu acesso permite apenas consultar."
  const titulo = String(form.get("titulo") ?? "").trim()
  if (!titulo || titulo.length > 100) return "Informe um título de até 100 caracteres."
  const dados = await lerApresentacao(form)
  if (typeof dados === "string") return dados
  if (!await salvarRegras(acesso, dados.campos, { ...dados, titulo })) return "Confira os campos do formulário."
  revalidatePath("/fila/formulario")
  revalidatePath("/fila/divulgacoes/nova")
  revalidatePath("/participar/" + acesso.comunidade)
  return null
}
