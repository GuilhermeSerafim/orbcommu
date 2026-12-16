export const camposConfiguraveis = ["linkedin", "situacoes", "atuacao", "instagram", "motivacao"] as const
export type Campo = typeof camposConfiguraveis[number]
export const modos = ["obrigatorio", "opcional", "oculto"] as const
export type Modo = typeof modos[number]
export type Regras = Record<Campo, Modo>
export const rotulos = {
  linkedin: "LinkedIn", situacoes: "Situação profissional", atuacao: "Atuação ou cargo",
  instagram: "Instagram", motivacao: "Motivação",
} satisfies Record<Campo, string>

export const situacoesProfissionais = [
  "Empregado", "Desempregado", "Empreendedor", "Estudante", "Buscando oportunidade", "Transição de carreira",
]
export const atuacoes = [
  "Estudante", "Desenvolvedor", "Analista", "DevOps", "Dados e IA", "Design", "Produto", "Qualidade",
  "Segurança", "Gestão", "Recrutamento", "Outra",
]
export const regrasMeetUp: Regras = {
  linkedin: "obrigatorio", situacoes: "obrigatorio", atuacao: "opcional", instagram: "opcional", motivacao: "oculto",
}
export const regrasBasicas: Regras = {
  linkedin: "oculto", situacoes: "oculto", atuacao: "oculto", instagram: "oculto", motivacao: "opcional",
}

export function regrasValidas(valor: unknown): valor is Regras {
  return !!valor && typeof valor === "object" && !Array.isArray(valor)
    && Object.keys(valor).length === camposConfiguraveis.length
    && camposConfiguraveis.every(campo => modos.includes((valor as Regras)[campo]))
}

export function versaoCampos(regras: Regras) {
  return camposConfiguraveis.map(campo => regras[campo]).join("-")
}
