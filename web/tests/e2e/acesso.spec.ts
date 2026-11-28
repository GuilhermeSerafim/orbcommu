import { expect } from "@playwright/test"
import { test } from "../support/playwright"
import { criarOperadores, fazerLogin } from "../support/operadores"

test("o login do OrbCommu é independente da comunidade", async ({ page }) => {
  await page.goto("/entrar")
  await expect(page).toHaveTitle("Entrar · OrbCommu")
  await expect(page.getByRole("heading", { name: "Entrar no OrbCommu" })).toBeVisible()
  await expect(page.locator("main img, a[href^='/participar/']")).toHaveCount(0)
  await expect(page.locator("body")).not.toContainText(/Meet Up|Tech SP/i)
})

test("isola a leitura entre sessões", async ({ browser, page }) => {
  test.setTimeout(90_000)
  const contas = await criarOperadores()
  const vinculada = await browser.newPage()
  const recusada = await browser.newPage()
  try {
    await page.goto("/fila")
    await expect(page).toHaveURL(/\/entrar$/)
    await fazerLogin(vinculada, contas.primeira)
    await expect(vinculada.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
    await fazerLogin(recusada, contas.semVinculo)
    const tituloFila = recusada.getByRole("heading", { name: "Fila de entrada" })
    await expect(recusada.getByRole("heading", { name: "Acesso recusado" })).toBeVisible()
    await expect(tituloFila).toHaveCount(0)
    await vinculada.reload()
    await expect(vinculada.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
    await recusada.goto("/fila")
    await expect(recusada.getByRole("heading", { name: "Acesso recusado" })).toBeVisible()
    await expect(tituloFila).toHaveCount(0)
    await vinculada.getByRole("button", { name: "Sair" }).click()
    await expect(vinculada).toHaveURL(/\/entrar$/)
    await vinculada.goto("/fila")
    await expect(vinculada).toHaveURL(/\/entrar$/)
    await fazerLogin(page, contas.leitora)
    await expect(page.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
  } finally {
    await Promise.all([vinculada.close(), recusada.close()])
    await contas.limpar()
  }
})

test("mostra que a autenticação está em andamento antes de abrir a fila", async ({ page }) => {
  const contas = await criarOperadores()
  const resposta = Promise.withResolvers<void>()
  try {
    await page.route("**/entrar", async rota => {
      const requisicao = rota.request()
      if (requisicao.method() === "POST" && requisicao.headers()["next-action"]) await resposta.promise
      await rota.continue()
    })
    try {
      await fazerLogin(page, contas.primeira)
      const envio = page.getByRole("button", { name: "Entrando…" })
      await expect(envio).toBeDisabled()
      await expect(envio.locator('img[src="/icon.svg"]')).toHaveCount(1)
    } finally {
      resposta.resolve()
    }
    await expect(page.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
  } finally {
    await page.close()
    await contas.limpar()
  }
})
