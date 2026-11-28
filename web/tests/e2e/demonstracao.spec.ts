import { expect } from "@playwright/test"
import { usarCasoDemonstracao, type CasoDemonstracao } from "../support/demonstracao"
import { test as base } from "../support/playwright"

const test = base.extend<{ caso: CasoDemonstracao }>({
  caso: async ({}, usar) => usarCasoDemonstracao(usar),
})

test("Acessar o Free abre o login diretamente", async ({ page }) => {
  await page.goto("/organizadores")
  const free = page.getByRole("article", { name: "Free", exact: true })
  const acesso = free.getByRole("link", { name: "Acessar o Free", exact: true })
  await expect(acesso).toHaveAttribute("href", "/entrar")
  await acesso.click()
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Senha", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Solicitar acesso ao Free" })).toHaveCount(0)
})

test("repetir a inscrição do Premium preserva a posição e permite pedir o Pro em separado", async ({ page, caso }) => {
  await page.goto("/organizadores")
  const premium = page.getByRole("button", { name: "Entrar na fila do Premium", exact: true })
  await premium.click()
  const dialogo = page.getByRole("dialog")
  await expect(dialogo).toHaveAccessibleName("Fila de acesso ao Premium")
  const contato = dialogo.getByRole("textbox", { name: "E-mail" })
  const enviar = dialogo.getByRole("button", { name: "Entrar na fila" })
  await contato.fill(caso.email)
  await page.route("**/api/demonstracao", async rota => {
    expect(rota.request().postDataJSON()).toEqual({ canal: "email", contato: caso.email, interesse: "premium" })
    const resposta = await rota.fetch()
    expect(resposta.status()).toBe(200)
    await rota.abort("failed")
  }, { times: 1 })

  await enviar.click()
  await expect(contato).toHaveValue(caso.email)
  await expect(dialogo.getByRole("alert")).toBeVisible()
  const antesDeReenviar = await caso.linhasPlanos()
  expect(antesDeReenviar).toMatchObject([{ canal: "email", contato: caso.email, plano: "premium" }])
  await enviar.click()
  await expect(dialogo.getByText("Você está na fila do Premium.", { exact: true })).toBeVisible()
  expect(await caso.linhasPlanos()).toEqual(antesDeReenviar)
  await page.keyboard.press("Escape")

  await page.getByRole("button", { name: "Entrar na fila do Pro", exact: true }).click()
  await contato.fill(caso.email)
  await enviar.click()
  await expect(dialogo.getByText("Você está na fila do Pro.", { exact: true })).toBeVisible()
  expect(await caso.linhasPlanos()).toEqual([
    antesDeReenviar[0],
    expect.objectContaining({ canal: "email", contato: caso.email, plano: "pro" }),
  ])
  expect(await caso.linhas()).toEqual([])
})

test("o Pro permite entrar na fila por WhatsApp e Escape devolve o foco", async ({ page, caso }) => {
  await page.goto("/organizadores")
  const pro = page.getByRole("article", { name: "Pro", exact: true })
  const botaoDeOrigem = pro.getByRole("button", { name: "Entrar na fila do Pro", exact: true })
  await botaoDeOrigem.click()
  const dialogo = page.getByRole("dialog")
  await expect(dialogo).toHaveAccessibleName("Fila de acesso ao Pro")
  const email = dialogo.getByRole("textbox", { name: "E-mail" })
  await email.fill(caso.email)
  await dialogo.getByRole("radio", { name: "WhatsApp" }).check()
  await expect(email).toHaveCount(0)
  await dialogo.getByRole("textbox", { name: "WhatsApp com DDD" }).fill(caso.telefone)
  const [requisicao] = await Promise.all([
    page.waitForRequest(req => req.method() === "POST" && req.url().endsWith("/api/demonstracao")),
    dialogo.getByRole("button", { name: "Entrar na fila" }).click(),
  ])
  expect(requisicao.postDataJSON()).toEqual({
    canal: "whatsapp",
    contato: caso.telefone,
    interesse: "pro",
  })
  await expect(dialogo.getByText("Você está na fila do Pro.", { exact: true })).toBeVisible()
  expect(await caso.linhasPlanos()).toMatchObject([{ canal: "whatsapp", contato: caso.telefone, plano: "pro" }])
  expect(await caso.linhas()).toEqual([])
  await page.keyboard.press("Escape")
  await expect(dialogo).toBeHidden()
  await expect(botaoDeOrigem).toBeFocused()
})

test("mostra o símbolo no botão enquanto a inscrição está em envio", async ({ page, caso }) => {
  const resposta = Promise.withResolvers<void>()
  await page.route("**/api/demonstracao", async rota => {
    if (rota.request().method() === "POST") await resposta.promise
    await rota.continue()
  })
  const dialogo = page.getByRole("dialog")
  try {
    await page.goto("/organizadores")
    await page.getByRole("button", { name: "Entrar na fila do Pro", exact: true }).click()
    await dialogo.getByRole("textbox", { name: "E-mail" }).fill(caso.email)
    await dialogo.getByRole("button", { name: "Entrar na fila" }).click()
    const envio = dialogo.getByRole("button", { name: "Enviando…" })
    await expect(envio).toBeDisabled()
    await expect(envio.locator('img[src="/icon.svg"]')).toHaveCount(1)
  } finally {
    resposta.resolve()
  }
  await expect(dialogo.getByText("Você está na fila do Pro.")).toBeVisible()
})
