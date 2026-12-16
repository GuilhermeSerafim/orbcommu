import { expect, it } from "vitest"
import { validarEntrada } from "../../lib/entrada"

const regras = { linkedin: "obrigatorio", situacoes: "obrigatorio", atuacao: "opcional", instagram: "opcional", motivacao: "oculto" } as const
const dados = {
  nome: "Ana Teste", telefone: "(11) 91234-5678", linkedin: "linkedin.com/in/ana-teste/?trk=evento",
  situacoes: ["Empregado", "Estudante", "Buscando oportunidade"], atuacao: "DevOps",
}

it("preserva as situações simultâneas e descarta respostas ocultas", () => {
  expect(validarEntrada({ ...dados, motivacao: "oculta", instagram: "" }, regras)).toEqual({
    ok: true, pedido: { nome: "Ana Teste", telefone: "5511912345678", motivacao: null,
      perfil: { linkedin: "https://www.linkedin.com/in/ana-teste", situacoes: dados.situacoes, atuacao: "DevOps" } },
  })
})

it.each([
  ["linkedin", ""], ["linkedin", "https://linkedin.com.outro.test/in/ana"], ["linkedin", "https://linkedin.com/company/empresa"],
  ["situacoes", []], ["situacoes", "Estudante"], ["situacoes", ["inexistente"]],
  ["atuacao", "xyz"], ["instagram", "javascript:alert(1)"],
] as const)("rejeita resposta inválida em %s", (campo, valor) => {
  expect(validarEntrada({ ...dados, [campo]: valor }, regras)).toMatchObject({ ok: false, campos: { [campo]: expect.any(String) } })
})

it("aplica a configuração da equipe e desconsidera a configuração enviada pelo público", () => {
  const atual = { ...regras, linkedin: "oculto", atuacao: "obrigatorio" } as const
  expect(validarEntrada({ ...dados, regras, atuacao: "" }, atual)).toMatchObject({ ok: false, campos: { atuacao: expect.any(String) } })
  expect(validarEntrada({ ...dados, instagram: "https://www.instagram.com/ana.teste/" }, atual)).toMatchObject({
    ok: true, pedido: { perfil: { instagram: "ana.teste" } },
  })
})
