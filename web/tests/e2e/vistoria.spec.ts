import { devices, expect, type Page } from "@playwright/test"
import { test } from "../support/playwright"
import { banco } from "../support/banco"
import { comFixtureConvite } from "../support/convite"
import { criarOperadores, fazerLogin } from "../support/operadores"
import { criarCasoPedido } from "../support/pedidos"

test.use({ userAgent: devices["Pixel 7"].userAgent })

async function conferirHistorico(page: Page, nome: string, acao: string, autor?: string) {
  const titulo = `Histórico de ${nome}`
  const abrir = page.getByRole("button", { name: titulo, exact: true })
  await expect(abrir).toHaveText("")
  await expect(abrir.locator("svg")).toBeVisible()
  await abrir.click()
  const dialogo = page.getByRole("dialog", { name: titulo, exact: true })
  const registro = dialogo.getByRole("listitem").filter({ has: page.getByText(acao, { exact: true }) })
  await expect(registro.locator("time")).toHaveText(/^\d{2}:\d{2}$/)
  if (autor) await expect(registro.getByText(autor, { exact: true })).toBeVisible()
  await expect(dialogo.getByRole("listitem").last()).toContainText("Pedido recebido")
  await page.keyboard.press("Escape")
  await expect(dialogo).toHaveCount(0)
  await expect(abrir).toBeFocused()
}

test("compartilha conversa, aprovação e encerramento entre contas", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const contas = await criarOperadores()
  const segunda = await browser.newPage()
  const leitora = await browser.newPage()
  const ana = criarCasoPedido()
  const bia = criarCasoPedido()
  try {
    await banco.query("update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('nome_exibicao', 'Marina') where id = $1", [contas.primeira.id])
    for (const { pedido } of [ana, bia]) {
      await banco.query("insert into orbcommu.pedidos (comunidade,nome,telefone,origem,situacao) values ('meet-up-tech-sp',$1,$2,'Link geral','Para analisar')", [pedido.nome, pedido.telefone])
    }

    await fazerLogin(page, contas.primeira)
    await fazerLogin(segunda, contas.segunda)
    await page.getByLabel("Pesquisar").fill(ana.pedido.nome)
    const linha = page.getByRole("listitem")
    await expect(linha).toContainText("Para analisar")
    const conversar = linha.getByRole("button", { name: "Conversar no WhatsApp" })
    await expect(conversar).toBeVisible()
    await page.context().route("https://wa.me/**", route => route.fulfill({ body: "WhatsApp simulado" }))
    const abriu = page.context().waitForEvent("page")
    await conversar.click()
    const conversa = await abriu
    await expect(conversa).toHaveURL("https://wa.me/" + ana.pedido.telefone)
    await conversa.close()
    await expect(conversar).toBeFocused()
    await expect(linha).not.toContainText("Marina")
    await conferirHistorico(page, ana.pedido.nome, "Conversa aberta no WhatsApp", "Marina")

    const buscaSegunda = segunda.getByLabel("Pesquisar")
    await buscaSegunda.fill(ana.pedido.nome)
    const linhaSegunda = segunda.getByRole("listitem")
    await conferirHistorico(segunda, ana.pedido.nome, "Conversa aberta no WhatsApp", "Marina")
    await segunda.bringToFront()
    const aprovacaoSegunda = linhaSegunda.getByRole("button", { name: "Aprovar" })
    await aprovacaoSegunda.focus()
    await expect(aprovacaoSegunda).toBeFocused()
    await page.bringToFront()
    await linha.getByRole("button", { name: "Aprovar" }).click()
    await expect(linha).toContainText("Aguardando vaga")
    await segunda.bringToFront()
    await segunda.evaluate(() => window.dispatchEvent(new Event("focus")))
    await expect(linhaSegunda).toContainText("Aguardando vaga")
    await expect(linhaSegunda.getByText("Aguardando vaga", { exact: true })).toBeFocused()
    await conferirHistorico(segunda, ana.pedido.nome, "Pedido aprovado", "Marina")
    await expect(buscaSegunda).toHaveValue(ana.pedido.nome)

    await page.getByLabel("Pesquisar").fill(bia.pedido.nome)
    await linha.getByRole("button", { name: "Conversar no WhatsApp" }).waitFor()
    await page.frameLocator('iframe[title="Abertura do WhatsApp"]').locator("html").evaluate(() => {
      const abrir = window.open
      window.open = () => {
        window.open = abrir
        return {
          closed: false,
          close() {},
          location: { replace() { throw new DOMException("Navegação bloqueada", "SecurityError") } },
        } as unknown as Window
      }
    })
    await linha.getByRole("button", { name: "Conversar no WhatsApp" }).click()
    await expect(linha.getByRole("link", { name: "Abrir a conversa" })).toHaveAttribute("href", "https://wa.me/" + bia.pedido.telefone)
    await conferirHistorico(page, bia.pedido.nome, "Conversa aberta no WhatsApp", "Marina")
    await expect(linha.getByRole("alert")).toHaveCount(0)

    await buscaSegunda.fill(bia.pedido.nome)
    await segunda.getByLabel("Situação").selectOption("Para analisar")
    await segunda.bringToFront()
    const encerramentoSegunda = linhaSegunda.getByRole("button", { name: "Encerrar pedido" })
    await encerramentoSegunda.focus()
    await expect(encerramentoSegunda).toBeFocused()
    await page.bringToFront()
    const encerrar = linha.getByRole("button", { name: "Encerrar pedido", exact: true })
    const acoes = linha.getByRole("group", { name: "Ações do pedido" })
    for (const largura of [1440, 320, 390]) {
      await page.setViewportSize({ width: largura, height: 844 })
      await expect(encerrar).toBeVisible()
      await expect(encerrar).toHaveCSS("border-top-width", "1px")
      const caixa = await encerrar.boundingBox()
      const grupo = await acoes.boundingBox()
      expect(caixa!.height).toBeGreaterThanOrEqual(44)
      if (largura < 600) expect(caixa!.width).toBeCloseTo(grupo!.width, 0)
      else expect(caixa!.width).toBeLessThan(grupo!.width)
    }
    await linha.getByRole("button", { name: "Aprovar" }).focus()
    await page.keyboard.press("Tab")
    await expect(encerrar).toBeFocused()
    await expect(encerrar).toHaveCSS("outline-style", "solid")
    await page.keyboard.press("Enter")
    await expect(linha).toContainText("Encerrado na vistoria")
    await segunda.bringToFront()
    await segunda.evaluate(() => window.dispatchEvent(new Event("focus")))
    await expect(linhaSegunda).toHaveCount(0)
    await expect(buscaSegunda).toBeFocused()
    await page.getByLabel("Situação").selectOption("Finalizados")
    await expect(linha).toContainText("Encerrado na vistoria")
    await conferirHistorico(page, bia.pedido.nome, "Pedido encerrado", "Marina")

    await fazerLogin(leitora, contas.leitora)
    const pendente = criarCasoPedido()
    try {
      await banco.query("insert into orbcommu.pedidos (comunidade,nome,telefone,origem,situacao) values ('meet-up-tech-sp',$1,$2,'Link geral','Para analisar')", [pendente.pedido.nome, pendente.pedido.telefone])
      const pedidos = leitora.getByRole("list", { name: "Pedidos em ordem de chegada" })
      await expect(pedidos).toBeVisible()
      await leitora.getByLabel("Pesquisar").fill(pendente.pedido.nome)
      const consulta = pedidos.getByRole("listitem").filter({ hasText: pendente.pedido.nome })
      await expect(consulta).toContainText("Para analisar")
      await expect(consulta.getByRole("group", { name: "Ações do pedido" })).toHaveCount(0)
      await expect(consulta.getByRole("button", { name: "Encerrar pedido" })).toHaveCount(0)
      await conferirHistorico(leitora, pendente.pedido.nome, "Pedido recebido")
    } finally { await pendente.limpar() }
  } finally {
    await Promise.all([ana.limpar(), bia.limpar(), segunda.close(), leitora.close()])
    await contas.limpar()
  }
})

test("identifica a chamada pendente e mantém a confirmação manual", async ({ page }) => {
  const contas = await criarOperadores()
  const pessoa = criarCasoPedido()
  try {
    await comFixtureConvite("meet-up-tech-sp", async convite => {
      await banco.query("insert into orbcommu.convites_do_grupo values ('meet-up-tech-sp',$1) on conflict (comunidade) do update set convite = excluded.convite", [convite])
      await banco.query("insert into orbcommu.pedidos (comunidade,nome,telefone,origem,situacao) values ('meet-up-tech-sp',$1,$2,'Link geral','Aguardando vaga')", [pessoa.pedido.nome, pessoa.pedido.telefone])
      await fazerLogin(page, contas.primeira)
      await page.getByLabel("Pesquisar").fill(pessoa.pedido.nome)
      const linha = page.getByRole("listitem").filter({ hasText: pessoa.pedido.nome })
      const confirmar = linha.getByRole("button", { name: "Confirmar envio" })
      const chamar = linha.getByRole("button", { name: "Chamar", exact: true })
      await expect(chamar).toBeVisible()
      await page.context().route("https://wa.me/**", route => route.fulfill({ body: "Conversa simulada" }))
      const resposta = Promise.withResolvers<void>()
      let posts = 0
      await page.route("**/fila", async route => {
        const pedido = route.request()
        if (pedido.method() === "POST" && pedido.headers()["next-action"]) {
          posts++
          await resposta.promise
        }
        await route.continue()
      })
      const abriu = page.context().waitForEvent("page")
      try {
        await chamar.press("Enter")
        const aba = await abriu
        expect(aba.url()).toBe("about:blank")
        await page.bringToFront()
        await page.keyboard.press("Enter")
        const pendente = linha.getByRole("button", { name: "Chamando…" })
        await expect(pendente).toHaveAttribute("aria-disabled", "true")
        await expect(pendente).toBeFocused()
        await expect.poll(() => posts).toBe(1)
        await expect(confirmar).toHaveCount(0)
      } finally {
        resposta.resolve()
      }
      const aba = await abriu
      await expect(aba).toHaveURL(url => url.hostname === "wa.me" && url.pathname === "/" + pessoa.pedido.telefone)
      await aba.close()
      await expect(confirmar).toBeEnabled()
      await expect(linha.locator(".situacao")).toBeFocused()
      expect(posts).toBe(1)
      expect((await pessoa.linhas())[0].enviado_em).toBeNull()
    })
  } finally {
    await Promise.all([pessoa.limpar(), contas.limpar()])
  }
})

test("compartilha o link do grupo apenas entre contas operacionais", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const contas = await criarOperadores()
  const segunda = await browser.newPage()
  const leitora = await browser.newPage()

  try {
    await comFixtureConvite("meet-up-tech-sp", async (convite) => {
      await fazerLogin(page, contas.primeira)
      await page.getByText("Link do grupo", { exact: true }).click()
      const campo = page.getByLabel("Link de convite do WhatsApp")
      await campo.fill(convite + "?mode=ac_t")
      await page.getByRole("button", { name: "Salvar link" }).click()
      await expect(page.getByText("Link salvo.")).toBeVisible()
      await expect(campo).toHaveValue(convite)

      await campo.fill("https://example.test/formulario")
      const resposta = Promise.withResolvers<void>()
      let posts = 0
      await page.route("**/fila", async route => {
        const pedido = route.request()
        if (pedido.method() === "POST" && pedido.headers()["next-action"]) {
          posts++
          await resposta.promise
        }
        await route.continue()
      })
      try {
        await page.getByRole("button", { name: "Salvar link" }).press("Enter")
        const salvando = page.getByRole("button", { name: "Salvando link…" })
        await expect(salvando).toBeFocused()
        await expect(salvando).toHaveAttribute("aria-disabled", "true")
        await page.keyboard.press("Enter")
        await expect.poll(() => posts).toBe(1)
      } finally {
        resposta.resolve()
      }
      await expect(page.getByText("Informe um link de convite do grupo do WhatsApp.")).toBeVisible()
      await expect(page.getByRole("button", { name: "Salvar link" })).toBeFocused()
      expect(posts).toBe(1)

      await fazerLogin(segunda, contas.segunda)
      await segunda.getByText("Link do grupo", { exact: true }).click()
      await expect(segunda.getByLabel("Link de convite do WhatsApp")).toHaveValue(convite)

      await fazerLogin(leitora, contas.leitora)
      await expect(leitora).toHaveURL(/\/fila$/)
      await expect(leitora.getByText("Link do grupo", { exact: true })).toHaveCount(0)
      await expect(leitora.getByLabel("Link de convite do WhatsApp")).toHaveCount(0)
      const lista = await leitora.request.get("/api/fila")
      expect(lista.ok()).toBe(true)
      expect(await lista.text()).not.toContain(new URL(convite).pathname.slice(1))
    })
  } finally {
    await Promise.all([segunda.close(), leitora.close()])
    await contas.limpar()
  }
})
