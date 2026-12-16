import type { Page } from "@playwright/test"

export const perfilTeste = { linkedin: "https://www.linkedin.com/in/exemplo-teste", situacoes: ["Estudante"] }

export async function preencherPerfil(page: Page) {
  await page.getByLabel("LinkedIn").fill(perfilTeste.linkedin)
  await page.getByRole("checkbox", { name: "Estudante", exact: true }).check()
}
