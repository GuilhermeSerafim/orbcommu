import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { expect } from "@playwright/test"
import { test } from "../support/playwright"
import { banco } from "../support/banco"
import { criarOperadores, fazerLogin } from "../support/operadores"
import { usarCasoPedido } from "../support/pedidos"

test("da divulgação ao pedido e aos resultados, com acesso por perfil", async ({ browser, page }) => {
  test.setTimeout(90_000)
  const contas = await criarOperadores()
  const nomeEvento = "Edição " + randomUUID()
  const visitante = await browser.newPage()
  const consulta = await browser.newPage()
  try {
    const resposta = Promise.withResolvers<void>()
    const navegacao = Promise.withResolvers<void>()
    await page.route(url => url.pathname === "/fila/divulgacoes", async route => {
      const pedido = route.request()
      const cabecalhos = pedido.headers()
      if (pedido.method() === "GET" && cabecalhos.rsc === "1"
        && !cabecalhos["next-router-prefetch"] && !cabecalhos["next-router-segment-prefetch"]) {
        navegacao.resolve()
        await resposta.promise
      }
      await route.continue()
    })
    const divulgacoes = page.getByRole("link", { name: "Divulgações", exact: true })
    try {
      await fazerLogin(page, contas.primeira)
      await divulgacoes.click()
      await navegacao.promise
      await expect(page.getByRole("link", { name: /^Divulgações/ }).locator(".indicador-espera")).toBeVisible()
      await expect(page.getByRole("link", { name: "Fila de entrada", exact: true }).locator(".indicador-espera")).toBeHidden()
    } finally {
      resposta.resolve()
    }
    await page.getByRole("link", { name: "Nova divulgação" }).click()
    await page.getByLabel("Nome do evento").fill(nomeEvento)
    await page.getByRole("button", { name: "Período da divulgação" }).click()
    await page.locator('[data-today="true"] button').click()
    await page.getByRole("button", { name: "Aplicar período" }).click()
    await page.getByRole("button", { name: "Gerar link e QR" }).click()
    await expect(page.getByRole("heading", { name: nomeEvento })).toBeVisible()
    const edicao = page.url()
    const scripts = Promise.withResolvers<void>()
    const chunks = "**/_next/static/chunks/*.js"
    await page.route(chunks, async route => {
      await scripts.promise
      await route.continue()
    })
    try {
      await page.goto(edicao, { waitUntil: "commit" })
      const esperaQR = page.getByRole("status").filter({ hasText: "Gerando QR…" })
      await expect(esperaQR.locator('.indicador-espera[data-tamanho="24"]')).toBeVisible()
      await expect(page.getByRole("link", { name: "Baixar QR" })).toHaveCount(0)
    } finally {
      scripts.resolve()
      await page.unroute(chunks)
    }
    const qr = page.getByRole("img", { name: "QR da divulgação" })
    await expect(qr).toHaveCSS("width", "160px")
    await expect(qr).toHaveCSS("height", "160px")
    const link = await page.getByLabel("Link da divulgação").inputValue()
    const baixar = page.getByRole("link", { name: "Baixar QR" })
    const png = await baixar.getAttribute("href")
    expect(png).toMatch(/^data:image\/png;base64,/)
    const download = page.waitForEvent("download")
    await baixar.click()
    const arquivo = await download
    expect(arquivo.suggestedFilename()).toBe(`orbcommu-${new URL(edicao).pathname.split("/").at(-1)}.png`)
    const conteudo = await readFile(await arquivo.path())
    expect(conteudo.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a")
    expect(conteudo.toString("base64")).toBe(png?.split(",")[1])
    await usarCasoPedido(async caso => {
      const previa = await visitante.request.get(link, { headers: { "User-Agent": "Twitterbot/1.0" } })
      const cabecalho = (await previa.text()).split("</head>")[0]
      expect(cabecalho).toContain(`property="og:title" content="${nomeEvento} · OrbCommu"`)
      expect(cabecalho).toContain(`property="og:url" content="https://orbcommu.vercel.app${new URL(link).pathname}"`)
      await visitante.goto(link)
      await visitante.getByLabel("Como você quer ser chamado?").fill(caso.pedido.nome)
      await visitante.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
      await visitante.getByRole("button", { name: "Enviar pedido" }).click()
      await expect(visitante.getByRole("heading", { name: /Recebemos seu pedido/ })).toBeVisible()
      expect(await caso.linhas()).toMatchObject([{ origem: nomeEvento }])
      await fazerLogin(consulta, contas.leitora)
      await expect(consulta.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
      await consulta.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(edicao).origin })
      await consulta.context().addInitScript(() => {
        HTMLCanvasElement.prototype.toDataURL = () => { throw new Error("Falha simulada do canvas") }
      })
      await consulta.goto(edicao)
      await expect(consulta.getByText("Não foi possível gerar o QR.")).toBeVisible()
      await expect(consulta.getByRole("link", { name: "Baixar QR" })).toHaveCount(0)
      await expect(consulta.getByLabel("Link da divulgação")).toHaveValue(link)
      await consulta.getByRole("button", { name: "Copiar link" }).click()
      await expect(consulta.getByText("Link copiado.")).toBeVisible()
      expect(await consulta.evaluate(() => navigator.clipboard.readText())).toBe(link)
      await expect(consulta.getByText("0 de 1 pessoa com entrada confirmada")).toBeVisible()
      await expect(consulta.getByRole("button", { name: "Encerrar divulgação" })).toHaveCount(0)
      await visitante.goto(link)
      await page.getByRole("button", { name: "Encerrar divulgação" }).click()
      const encerramento = Promise.withResolvers<void>()
      await page.route(edicao, async route => {
        if (route.request().method() === "POST") await encerramento.promise
        await route.continue()
      })
      try {
        const dialogo = page.getByRole("dialog", { name: "Encerrar divulgação?" })
        await dialogo.getByRole("button", { name: "Encerrar de vez" }).click()
        const encerrando = dialogo.getByRole("button", { name: "Encerrando…" })
        await expect(encerrando).toBeDisabled()
        await expect(encerrando.locator(".indicador-espera")).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(dialogo).toBeVisible()
      } finally {
        encerramento.resolve()
      }
      await expect(page.getByText("Encerrada", { exact: true })).toBeVisible()
      await visitante.getByLabel("Como você quer ser chamado?").fill(caso.pedido.nome)
      await visitante.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
      await visitante.getByRole("button", { name: "Enviar pedido" }).click()
      await expect(visitante.getByRole("heading", { name: "Divulgação encerrada" })).toBeVisible()
      await visitante.reload()
      await expect(visitante.getByRole("heading", { name: "Divulgação encerrada" })).toBeVisible()
      expect(await caso.linhas()).toHaveLength(1)
    })
  } finally {
    await visitante.close()
    await consulta.close()
    await banco.query("delete from orbcommu.divulgacoes where comunidade = 'meet-up-tech-sp' and nome = $1", [nomeEvento])
    await contas.limpar()
  }
})
