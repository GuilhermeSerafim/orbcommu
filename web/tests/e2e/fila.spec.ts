import { randomInt, randomUUID } from "node:crypto"
import { expect } from "@playwright/test"
import { test } from "../support/playwright"
import { preencherPerfil } from "../support/perfil"
import { banco } from "../support/banco"
import { criarOperadores, fazerLogin } from "../support/operadores"

test.describe.configure({ timeout: 90_000 })
const comunidade = "meet-up-tech-sp"
const marcador = randomUUID()
const ids: string[] = []
const numero = () => "55119" + String(randomInt(100000000)).padStart(8, "0")
async function semear(nome: string) {
  const telefone = numero()
  const { rows } = await banco.query(
    `insert into orbcommu.pedidos(comunidade,nome,telefone,origem,situacao)
     values ($1,$2,$3,'Link geral','Para analisar') returning id`,
    [comunidade, nome + " " + marcador, telefone],
  )
  ids.push(rows[0].id)
  return telefone
}

test.afterEach(async () => {
  await banco.query("delete from orbcommu.pedidos where id = any($1::bigint[])", [ids.splice(0)])
})

test("protege também o total filtrado", async ({ page, browser, request }) => {
  await semear("Ana")
  const contas = await criarOperadores()
  const recusada = await browser.newPage()
  const url = "/api/fila?busca=" + marcador
  try {
    await fazerLogin(page, contas.leitora)
    await expect(page.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
    await fazerLogin(recusada, contas.semVinculo)
    await expect(recusada.getByRole("heading", { name: "Acesso recusado" })).toBeVisible()
    const autorizada = await page.request.get(url)
    expect(autorizada.status()).toBe(200)
    expect(autorizada.headers()["cache-control"]).toBe("private, no-store")
    expect((await autorizada.json()).total).toBe(1)
    for (const [cliente, status] of [[request, 401], [recusada.request, 403]] as const) {
      const res = await cliente.get(url)
      expect(res.status()).toBe(status)
      expect(await res.json()).toEqual({ erro: "acesso" })
      expect(res.headers()["cache-control"]).toBe("private, no-store")
    }
  } finally {
    await recusada.close()
    await contas.limpar()
  }
})

for (const largura of [390, 1280]) {
  test(`mostra a estrutura da fila e libera os pedidos antes dos indicadores em ${largura}px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 800 })
    const contas = await criarOperadores()
    const pedidos = Promise.withResolvers<void>()
    const resumo = Promise.withResolvers<void>()
    try {
      await semear("Ana")
      await page.route("**/api/fila?**", async rota => {
        await pedidos.promise
        await rota.continue()
      })
      await page.route("**/api/fila/resumo?**", async rota => {
        await resumo.promise
        await rota.continue()
      })
      await fazerLogin(page, contas.primeira)

      const lista = page.getByRole("region", { name: "Consulta de pedidos" })
      const linhas = lista.locator("[data-esqueleto-pedido]")
      const contadores = page.locator("[data-esqueleto-indicador]")
      const grafico = page.getByRole("region", { name: "Resultados dos pedidos" })
      await expect(linhas).toHaveCount(5)
      await expect(linhas.first()).toBeVisible()
      await expect(linhas.first()).toHaveAttribute("aria-hidden", "true")
      await expect(linhas.locator("button, a, input")).toHaveCount(0)
      await expect(lista.getByText("Nenhum pedido encontrado.")).toHaveCount(0)
      await expect(lista.getByRole("status")).toHaveText("Carregando pedidos…")
      await expect(contadores).toHaveCount(4)
      await expect(contadores.first()).toBeVisible()
      const conversao = page.getByRole("region", { name: "Quantos pedidos viraram entrada?" })
      const legenda = conversao.locator("p [data-slot=skeleton]")
      await expect(legenda).toHaveCSS("width", "160px")
      await expect(grafico.getByRole("tabpanel").locator("[data-slot=skeleton]").first()).toBeVisible()
      await expect(page.getByRole("button", { name: /^Para analisar\./ })).toBeEnabled()

      const tamanho = lista.getByLabel("Pessoas por página")
      await tamanho.selectOption("10")
      await expect(linhas).toHaveCount(10)
      await tamanho.selectOption("20")
      await expect(linhas).toHaveCount(20)
      const busca = lista.getByLabel("Pesquisar")
      await busca.fill(marcador)
      await expect(busca).toBeFocused()
      pedidos.resolve()
      await expect(lista.getByText("1–1 de 1")).toBeVisible()
      await expect(lista.getByRole("listitem")).toContainText("Ana")
      await expect(lista.getByRole("button", { name: /^Histórico de Ana/ })).toBeEnabled()
      await expect(contadores).toHaveCount(4)

      resumo.resolve()
      await expect(contadores).toHaveCount(0)
      await expect(page.getByRole("button", { name: /^Para analisar, \d+/ })).toBeEnabled()
    } finally {
      pedidos.resolve()
      resumo.resolve()
      await contas.limpar()
    }
  })
}

test("mantém o foco ao carregar os indicadores novamente", async ({ page }) => {
  const contas = await criarOperadores()
  const falha = Promise.withResolvers<void>()
  const sucesso = Promise.withResolvers<void>()
  let tentativa = 0
  try {
    await page.route("**/api/fila/resumo?**", async rota => {
      if (tentativa < 2) {
        if (tentativa === 1) await falha.promise
        await rota.fulfill({ status: 500 })
        return
      }
      await sucesso.promise
      await rota.continue()
    })
    await fazerLogin(page, contas.leitora)
    const painel = page.getByRole("region", { name: "Indicadores da fila", exact: true })
    const botao = painel.getByRole("button", { name: "Tentar carregar indicadores" })
    const carregando = painel.getByText("Carregando indicadores…")
    await botao.focus()
    tentativa = 1
    await botao.press("Enter")
    await expect(painel).toBeFocused()
    await expect(carregando).toHaveClass("sr-only")
    falha.resolve()
    await expect(botao).toBeVisible()
    await expect(painel).toBeFocused()

    await page.keyboard.press("Tab")
    await expect(botao).toBeFocused()
    tentativa = 2
    await botao.press("Enter")
    await expect(painel).toBeFocused()
    await expect(carregando).toHaveClass("sr-only")
    sucesso.resolve()
    await expect(carregando).toHaveCount(0)
    await expect(painel.getByRole("button", { name: /^Para analisar, \d+/ })).toBeVisible()
    await expect(painel).toBeFocused()
  } finally {
    falha.resolve()
    sucesso.resolve()
    await contas.limpar()
  }
})

test("busca a partir da página dois", async ({ page }) => {
  const contas = await criarOperadores()
  try {
    const telefone = await semear("Ana")
    for (let i = 1; i < 6; i++) await semear("Bia " + i)
    await fazerLogin(page, contas.primeira)
    const busca = page.getByLabel("Pesquisar")
    await busca.fill(marcador)
    await expect(page.getByText("1–5 de 6")).toBeVisible()
    await page.getByRole("button", { name: "Próxima página" }).click()
    await expect(page.getByText("6–6 de 6")).toBeVisible()
    await page.getByLabel("Situação").selectOption("Para analisar")
    await page.getByRole("button", { name: "Próxima página" }).click()
    await expect(page.getByText("6–6 de 6")).toBeVisible()
    await busca.fill("(11) " + telefone.slice(4,9) + "-" + telefone.slice(9))
    await expect(page.getByText("1–1 de 1")).toBeVisible()
    await expect(page.getByRole("listitem")).toContainText("Ana")
    await busca.fill("ausente-" + marcador)
    await expect(page.getByText("0 de 0")).toBeVisible()
  } finally { await contas.limpar() }
})

test("os indicadores abrem a fila correspondente e comparam a mesma coorte por origem", async ({ page }) => {
  const contas = await criarOperadores()
  try {
    await semear("Jo")
    await fazerLogin(page, contas.leitora)
    const pendencias = page.getByRole("region", { name: "Pendências da fila" })
    await pendencias.getByRole("button", { name: /^Para analisar, \d+/ }).click()
    await expect(page.getByLabel("Situação", { exact: true })).toHaveValue("Para analisar")
    await expect(page.getByRole("heading", { name: "Pedidos da fila" })).toBeFocused()
    await page.getByLabel("Pesquisar").fill(marcador)
    await expect(page.getByRole("listitem")).toContainText("Jo")

    const grafico = page.getByRole("region", { name: "Resultados dos pedidos" })
    const resposta = page.waitForResponse(resp => resp.url().endsWith("/api/fila/resumo?dias=30") && resp.ok())
    await grafico.getByRole("button", { name: "30 dias" }).click()
    await resposta
    await grafico.getByRole("tab", { name: "Por divulgação" }).click()
    await expect(grafico.getByRole("tabpanel")).toContainText("Entradas confirmadas por origem")
    await grafico.getByRole("tab", { name: "Etapas da fila" }).click()
    const rotulo = grafico.locator("svg text").filter({ hasText: /^Entradas confirmadas$/ })
    await expect(rotulo).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const margemEsquerda = await rotulo.evaluate(texto =>
      texto.getBoundingClientRect().left - texto.closest("svg")!.getBoundingClientRect().left)
    expect(margemEsquerda).toBeGreaterThanOrEqual(0)
  } finally { await contas.limpar() }
})

test("mantém a leitura e a altura do gráfico ao trocar as abas e aguardar outro período", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const contas = await criarOperadores()
  let responder!: () => void
  const espera = new Promise<void>(resolve => { responder = resolve })
  let segurarSemana = false
  let liberarSemana!: () => void
  const esperaSemana = new Promise<void>(resolve => { liberarSemana = resolve })
  await page.route("**/api/fila/resumo?*", async rota => {
    const mes = new URL(rota.request().url()).searchParams.get("dias") === "30"
    if (mes) await espera
    if (!mes && segurarSemana) await esperaSemana
    const confirmadas = mes ? [6, 5, 4, 2, 1] : [2, 1, 1, 1, 0]
    await rota.fulfill({ json: {
      dias: mes ? 30 : 7,
      escala: { pedidos: 45, entradasPorOrigem: 6 },
      atuais: { paraAnalisar: 3, aguardandoVaga: 2, chamadaIniciada: 1, aConferir: 1, esperaMaisAntigaMs: 7200000 },
      funil: mes ? { recebidos: 45, aprovados: 33, convitesEnviados: 28, entradasConfirmadas: 18 }
        : { recebidos: 20, aprovados: 11, convitesEnviados: 9, entradasConfirmadas: 5 },
      divulgacoes: confirmadas.map((entradasConfirmadas, i) => ({ nome: "Canal " + (i + 1), pedidos: mes ? 9 : 4, entradasConfirmadas })),
      atualizarEmMs: null,
    } })
  })
  try {
    await fazerLogin(page, contas.leitora)
    const leitura = page.getByRole("region", { name: "Quantos pedidos viraram entrada?" })
    const grafico = page.getByRole("region", { name: "Resultados dos pedidos" })
    const etapas = grafico.getByRole("tab", { name: "Etapas da fila" })
    const origens = grafico.getByRole("tab", { name: "Por divulgação" })
    const painel = grafico.getByRole("tabpanel")
    const tituloLista = page.getByRole("heading", { name: "Pedidos da fila" })
    const posicaoLista = () => tituloLista.evaluate(el => el.getBoundingClientRect().top + window.scrollY)
    const alturaGrafico = () => grafico.evaluate(el => el.getBoundingClientRect().height)
    await expect(leitura).toContainText("25%")
    await expect(leitura.locator('[aria-live="polite"], [aria-live="assertive"], [role="status"], [role="alert"]')).toHaveCount(0)
    await expect(painel.locator("dd")).toHaveText(["20", "11", "9", "5"])
    await page.evaluate(() => document.fonts.ready)
    const alturaInicial = await alturaGrafico()
    const topoInicial = await posicaoLista()
    await origens.click()
    await expect(painel.getByText(/^Canal \d+$/)).toHaveCount(5)
    expect.soft(Math.abs(await alturaGrafico() - alturaInicial)).toBeLessThanOrEqual(1)
    expect.soft(Math.abs(await posicaoLista() - topoInicial)).toBeLessThanOrEqual(1)
    await expect.soft(grafico.getByText(/Pedidos recebidos nos últimos \d+ dias/i)).toHaveCount(0, { timeout: 1000 })

    const requisicao = page.waitForRequest(req => req.url().endsWith("/api/fila/resumo?dias=30"))
    await grafico.getByRole("button", { name: "30 dias" }).click()
    await requisicao
    await expect.soft(grafico.getByRole("status")).toHaveText("Exibindo 7 dias enquanto atualiza…", { timeout: 1000 })
    expect.soft(Math.abs(await alturaGrafico() - alturaInicial)).toBeLessThanOrEqual(1)
    expect.soft(Math.abs(await posicaoLista() - topoInicial)).toBeLessThanOrEqual(1)
    await expect.soft(leitura).toContainText("25%", { timeout: 1000 })
    await expect.soft(painel.getByText("2 de 4 pedidos")).toBeVisible({ timeout: 1000 })
    await etapas.click()
    await expect.soft(painel.locator("dd")).toHaveText(["20", "11", "9", "5"], { timeout: 1000 })
    await expect.soft(painel.locator("svg text").filter({ hasText: /^20$/ })).toBeVisible({ timeout: 1000 })

    // Amostra as mudanças do percentual exibido para detectar contagem animada mesmo com o movimento reduzido.
    const monitor = await leitura.evaluateHandle((el: HTMLElement) => {
      const valores = new Set<string>()
      const registrar = () => {
        for (const percentual of el.innerText.match(/\d+\s*%/g) ?? []) valores.add(percentual.replace(/\s/g, ""))
      }
      const observador = new MutationObserver(registrar)
      observador.observe(el, { childList: true, subtree: true, characterData: true })
      return { valores, observador }
    })
    responder()
    await expect(leitura).toContainText("18 de 45")
    await expect(grafico.getByText("Exibindo 7 dias enquanto atualiza…")).toHaveCount(0)
    await expect(leitura).toContainText("40%")
    await expect(painel.locator("dd")).toHaveText(["45", "33", "28", "18"])
    const percentuais = await monitor.evaluate(async ({ valores, observador }) => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      observador.disconnect()
      return [...valores]
    })
    expect(percentuais).toContain("40%")
    expect(percentuais.filter(valor => valor !== "25%" && valor !== "40%")).toEqual([])
    await origens.click()
    await expect(painel.getByText("6 de 9 pedidos")).toBeVisible()
    await expect(painel.getByText(/^Canal \d+$/)).toHaveCount(5)
    expect.soft(Math.abs(await alturaGrafico() - alturaInicial)).toBeLessThanOrEqual(1)
    expect.soft(Math.abs(await posicaoLista() - topoInicial)).toBeLessThanOrEqual(1)
    segurarSemana = true
    const revalidacao = page.waitForRequest(req => req.url().endsWith("/api/fila/resumo?dias=7"))
    await grafico.getByRole("button", { name: "7 dias" }).click()
    await revalidacao
    await expect(leitura).toContainText("5 de 20")
    await expect(painel.getByText("2 de 4 pedidos")).toBeVisible()
  } finally {
    responder()
    liberarSemana()
    await contas.limpar()
  }
})

test("descarta resposta atrasada e limpa a fila ao perder o acesso", async ({ page }) => {
  const contas = await criarOperadores()
  let liberar!: () => void
  const bloqueio = new Promise<void>(resolve => { liberar = resolve })
  let concluir!: () => void
  const antigaConcluida = new Promise<void>(resolve => { concluir = resolve })
  const atualizar = Promise.withResolvers<void>()
  try {
    await semear("Ana")
    await semear("Bia")
    const buscaAna = "Ana " + marcador
    const buscaAntiga = "Bia " + marcador
    await fazerLogin(page, contas.primeira)
    const busca = page.getByLabel("Pesquisar")
    await busca.fill(buscaAna)
    await expect(page.getByText("1–1 de 1")).toBeVisible()
    const pendencias = page.getByRole("region", { name: "Pendências da fila" })
    await expect(pendencias.getByRole("button", { name: /^Para analisar, \d+/ })).toBeVisible()
    const antiga = page.waitForRequest(req => new URL(req.url()).searchParams.get("busca") === buscaAntiga)
    await page.route("**/api/fila?**", async route => {
      if (new URL(route.request().url()).searchParams.get("busca") === buscaAntiga) {
        const resposta = await route.fetch()
        await bloqueio
        try { await route.fulfill({ response: resposta }) } finally { concluir() }
      } else {
        await atualizar.promise
        await route.continue()
      }
    })
    const atualizacao = page.waitForRequest(req => new URL(req.url()).searchParams.get("busca") === buscaAna)
    await page.evaluate(() => window.dispatchEvent(new Event("focus")))
    await atualizacao
    await expect(page.getByRole("listitem")).toContainText("Ana")
    await expect(page.locator("[data-esqueleto-pedido]")).toHaveCount(0)

    await busca.fill(buscaAntiga)
    await antiga
    await expect(page.getByRole("listitem")).toHaveCount(0)
    await expect(busca).toBeFocused()
    await busca.fill(buscaAna)
    atualizar.resolve()
    await expect(page.getByText("1–1 de 1")).toBeVisible()
    liberar()
    await antigaConcluida
    await expect(page.getByRole("listitem")).toHaveCount(1)
    await expect(page.getByRole("listitem")).toContainText("Ana")
    await page.context().clearCookies()
    await busca.fill("outra")
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Esta sessão não tem acesso")
    await expect(page.getByRole("listitem")).toHaveCount(0)
    await expect(page.getByText("1–1 de 1")).toHaveCount(0)
    await expect(pendencias).toHaveCount(0)
  } finally {
    atualizar.resolve()
    liberar()
    await contas.limpar()
  }
})

test("compartilha o pedido entre dois operadores", async ({ browser, page }) => {
  const contas = await criarOperadores()
  const primeira = await browser.newPage()
  const segunda = await browser.newPage()
  const telefone = numero()
  const nome = "Ana " + marcador
  try {
    for (const entrada of [nome, "Bea " + marcador]) {
      await page.goto("/participar/meet-up-tech-sp")
      await page.getByLabel("Nome completo").fill(entrada)
      await page.getByLabel("WhatsApp com DDD").fill(telefone)
      await preencherPerfil(page)
      await page.getByRole("button", { name: "Enviar pedido" }).click()
      await expect(page.getByText("Recebemos seu pedido para entrar na Meet Up Tech SP.")).toBeVisible()
    }
    const instantes: string[] = []
    for (const [painel, conta] of [[primeira, contas.primeira], [segunda, contas.segunda]] as const) {
      await fazerLogin(painel, conta)
      await expect(painel.getByRole("heading", { name: "Fila de entrada" })).toBeVisible()
      await painel.reload()
      await painel.getByLabel("Pesquisar").fill(telefone)
      const linha = painel.getByRole("listitem")
      await expect(linha).toHaveCount(1)
      for (const texto of [nome, "Link geral", "Para analisar"]) await expect(linha).toContainText(texto)
      const instante = await linha.locator("time").getAttribute("datetime")
      expect(instante).toBeTruthy()
      instantes.push(instante!)
    }
    expect(instantes[0]).toBe(instantes[1])
  } finally {
    await banco.query("delete from orbcommu.pedidos where comunidade=$1 and telefone=$2 and nome=$3", [comunidade, telefone, nome])
    await Promise.all([primeira.close(), segunda.close()])
    await contas.limpar()
  }
})
