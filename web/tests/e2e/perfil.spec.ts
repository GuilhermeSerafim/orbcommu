import { expect } from "@playwright/test"
import { test } from "../support/playwright"
import { criarOperadores, fazerLogin } from "../support/operadores"
import { usarCasoPedido } from "../support/pedidos"

test("a equipe consulta o perfil da pessoa antes da vistoria", async ({ page, browser }) => {
  test.setTimeout(90000)
  const contas = await criarOperadores()
  const equipe = await browser.newPage()
  try {
    await usarCasoPedido(async caso => {
      await page.goto("/participar/meet-up-tech-sp")
      await expect(page.getByLabel("Nome completo")).toBeVisible()
      await page.getByLabel("Nome completo").fill(caso.pedido.nome)
      await page.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
      await page.getByLabel("LinkedIn").fill("linkedin.com/in/exemplo-teste")
      await page.getByRole("button", { name: "Enviar pedido" }).click()
      await expect(page.locator("form").getByRole("alert")).toContainText("situação")
      for (const nome of ["Empregado", "Estudante", "Buscando oportunidade"]) {
        await page.getByRole("checkbox", { name: nome, exact: true }).check()
      }
      await page.getByLabel("Atuação ou cargo").selectOption("DevOps")
      await page.getByRole("button", { name: "Enviar pedido" }).click()
      await expect(page.getByRole("heading", { name: /Recebemos seu pedido/ })).toBeVisible()
      await fazerLogin(equipe, contas.primeira)
      await equipe.getByLabel("Pesquisar").fill(caso.pedido.telefone)
      await equipe.getByRole("button", { name: "Ver perfil de " + caso.pedido.nome }).click()
      const ficha = equipe.getByRole("dialog")
      for (const valor of ["Empregado", "Estudante", "Buscando oportunidade", "DevOps"]) {
        await expect(ficha).toContainText(valor)
      }
      await expect(ficha.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/exemplo-teste")
      await equipe.keyboard.press("Escape")
      await equipe.getByRole("link", { name: "Link único", exact: true }).click()
      await expect(equipe.getByLabel("Título do formulário")).toHaveValue("Pedir entrada na Meet Up Tech SP")
      await expect(equipe.getByLabel("Data do evento")).toHaveCount(0)
      await equipe.getByRole("button", { name: "Verde", exact: true }).click()
      await expect(equipe.locator(".amostra-evento")).toHaveAttribute("data-cor-evento", "#007966")
      await expect(equipe.getByLabel("LinkedIn")).toHaveValue("obrigatorio")
      await expect(equipe.getByLabel("Instagram")).toHaveValue("opcional")
      await equipe.getByLabel("Instagram").selectOption("oculto")
      await expect(equipe.getByRole("button", { name: "Salvar alterações" })).toBeEnabled()
      await fazerLogin(page, contas.leitora)
      await expect(page.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
      await page.goto("/fila/formulario")
      await expect(page.getByLabel("Instagram")).toBeDisabled()
      await expect(page.getByLabel("Título do formulário")).toBeDisabled()
      await expect(page.getByRole("button", { name: "Salvar alterações" })).toHaveCount(0)
    })
  } finally {
    await equipe.close()
    await contas.limpar()
  }
})
