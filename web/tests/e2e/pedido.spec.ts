import { expect } from "@playwright/test"
import { test as base } from "../support/playwright"
import { perfilTeste, preencherPerfil } from "../support/perfil"
import { usarCasoPedido, type CasoPedido } from "../support/pedidos"

const test = base.extend<{ caso: CasoPedido }>({ caso: async ({}, usar) => usarCasoPedido(usar) })
const confirmacao = "Recebemos seu pedido para entrar na Meet Up Tech SP."

test("o endereço antigo dos organizadores redireciona para a landing", async ({ request }) => {
  expect((await request.get("/organizadores", { maxRedirects: 0 })).headers().location).toBe("/")
})

test("os links públicos entregam as imagens de compartilhamento no HTML inicial", async ({ request }) => {
  for (const [rota, imagem] of [["/", "orbcommu"], ["/participar/meet-up-tech-sp", "meet-up-tech-sp"]]) {
    const resposta = await request.get(rota, { headers: { "User-Agent": "WhatsApp/2.24" } })
    const cabecalho = (await resposta.text()).split("</head>")[0]
    const caminho = `/compartilhar/${imagem}.jpg`
    const url = `https://orbcommu.vercel.app${caminho}`
    expect(cabecalho).toContain(`property="og:image" content="${url}"`)
    expect(cabecalho).toContain(`name="twitter:image" content="${url}"`)
    expect(cabecalho).toContain('name="twitter:card" content="summary_large_image"')
    const foto = await request.get(caminho)
    expect(foto.status()).toBe(200)
    expect(foto.headers()["content-type"]).toContain("image/jpeg")
  }
})

test("o link público abre o formulário da comunidade", async ({ page }) => {
  await page.goto("/participar/meet-up-tech-sp")
  await expect(page.getByRole("heading", { name: "Pedir entrada na Meet Up Tech SP" })).toBeVisible()
  await expect(page.locator('a[href="/entrar"]')).toHaveCount(0)
})

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`o formulário continua disponível quando a foto demora e falha em ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const requisicao = Promise.withResolvers<void>()
    const resposta = Promise.withResolvers<void>()
    await page.route(url =>
      url.pathname === "/_next/image" &&
      /^\/_next\/static\/media\/meetup\.[\w-]+\.jpg$/.test(url.searchParams.get("url") ?? ""),
    async rota => {
      requisicao.resolve()
      await resposta.promise
      await rota.abort()
    }, { times: 1 })

    const foto = page.getByRole("img", { name: /Microsoft Reactor/ })
    const cartaz = page.locator(".cartaz-foto")
    const nome = page.getByLabel("Nome completo")
    let altura = 0
    try {
      await page.goto("/participar/meet-up-tech-sp", { waitUntil: "domcontentloaded" })
      await requisicao.promise
      altura = await cartaz.evaluate(el => el.getBoundingClientRect().height)
      expect(altura).toBeGreaterThan(0)
      await expect(foto).not.toHaveCSS("background-image", "none")
      await nome.fill("Ana")
      await foto.evaluate(el => {
        el.addEventListener("error", () => el.setAttribute("data-foto-falhou", ""), { once: true })
      })
    } finally {
      resposta.resolve()
    }

    await expect(foto).toHaveAttribute("data-foto-falhou", "")
    await expect(foto).toHaveCSS("background-image", "none")
    await expect(nome).toHaveValue("Ana")
    await expect(nome).toBeEditable()
    expect(await cartaz.evaluate(el => el.getBoundingClientRect().height)).toBe(altura)

    await page.reload()
    await expect.poll(() => foto.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
    await expect(foto).toHaveCSS("background-image", "none")
    expect(await cartaz.evaluate(el => el.getBoundingClientRect().height)).toBe(altura)
  })
}

test("o pedido pelo link do evento registra a origem na fila da comunidade", async ({ page, caso }) => {
  await page.goto("/participar/meet-up-tech-sp?origem=workshop-ia-novembro")
  await page.getByLabel("Nome completo").fill(caso.pedido.nome)
  await page.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
  await preencherPerfil(page)
  await page.getByRole("button", { name: "Enviar pedido" }).click()
  await expect(page.getByText(confirmacao)).toBeVisible()
  expect(await caso.linhas()).toEqual([expect.objectContaining({
    comunidade: "meet-up-tech-sp", origem: "workshop-ia-novembro",
  })])
  await page.request.post("/api/pedidos/meet-up-tech-sp?origem=outra-edicao", { data: { ...caso.pedido, ...perfilTeste } })
  expect(await caso.linhas()).toEqual([expect.objectContaining({ origem: "workshop-ia-novembro" })])
})

test("uma origem ambígua mantém o pedido no link geral", async ({ request, caso }) => {
  const resposta = await request.post("/api/pedidos/meet-up-tech-sp?origem=evento-a&origem=evento-b", { data: { ...caso.pedido, ...perfilTeste } })
  expect(resposta.ok()).toBe(true)
  expect(await caso.linhas()).toEqual([expect.objectContaining({ comunidade: "meet-up-tech-sp", origem: "Link geral" })])
})

test("a API exige o perfil nas duas rotas e pede revisão se o formulário mudou", async ({ request, caso }) => {
  for (const rota of ["/api/pedidos", "/api/pedidos/meet-up-tech-sp"]) {
    const incompleto = await request.post(rota, { data: caso.pedido })
    expect(incompleto.status()).toBe(422)
    expect(await incompleto.json()).toMatchObject({ campos: { linkedin: expect.any(String), situacoes: expect.any(String) } })
    const alterado = await request.post(rota, { data: { ...caso.pedido, ...perfilTeste }, headers: { "X-Formulario": "antigo" } })
    expect(alterado.status()).toBe(409)
  }
  expect(await caso.linhas()).toHaveLength(0)
})

test("um endereço de fila desconhecido não recebe pedidos", async ({ request, caso }) => {
  expect((await request.get("/participar/sem-cadastro")).status()).toBe(404)
  expect((await request.post("/api/pedidos/sem-cadastro", { data: { ...caso.pedido, ...perfilTeste } })).status()).toBe(404)
  expect(await caso.linhas()).toHaveLength(0)
})

test("envia pelo link geral no celular", async ({ page, caso }) => {
  const { nome, telefone } = caso.pedido
  await page.goto("/participar/meet-up-tech-sp")
  await page.getByLabel("Nome completo").fill(nome)
  await page.getByLabel("WhatsApp com DDD").fill(telefone)
  await preencherPerfil(page)
  await page.getByRole("button", { name: "Enviar pedido" }).click()
  await expect(page.getByText(confirmacao, { exact: true })).toBeVisible()
  await expect(page.getByText("Se seu pedido for aprovado, a equipe vai chamar você pelo WhatsApp quando chegar a sua vez.")).toBeVisible()
  expect(await caso.linhas()).toEqual([expect.objectContaining(caso.pedido)])
})

test("recupera a confirmação após perder a resposta", async ({ page, caso }) => {
  const { nome, telefone } = caso.pedido
  await page.goto("/participar/meet-up-tech-sp")
  const campoNome = page.getByLabel("Nome completo")
  const campoTelefone = page.getByLabel("WhatsApp com DDD")
  const campoInstagram = page.getByLabel("Instagram")
  const enviar = page.getByRole("button", { name: "Enviar pedido" })
  await campoNome.fill(nome)
  await campoTelefone.fill(telefone)
  await campoInstagram.fill("@exemplo.teste")
  await preencherPerfil(page)
  await page.route("**/api/pedidos/meet-up-tech-sp", async route => {
    const resposta = await route.fetch()
    expect(resposta.status()).toBe(200)
    await route.abort("failed")
  }, { times: 1 })
  await enviar.click()
  await expect(page.locator("form").getByRole("alert")).toHaveText("Não foi possível guardar seu pedido. Tente enviar novamente.")
  await expect(campoNome).toHaveValue(nome)
  await expect(campoTelefone).toHaveValue(telefone)
  await expect(campoInstagram).toHaveValue("@exemplo.teste")
  await expect(page.getByRole("checkbox", { name: "Estudante", exact: true })).toBeChecked()
  const antes = await caso.linhas()
  expect(antes).toEqual([expect.objectContaining({ nome, telefone, perfil: { ...perfilTeste, instagram: "exemplo.teste" } })])
  await enviar.click()
  await expect(page.getByText(confirmacao, { exact: true })).toBeVisible()
  expect(await caso.linhas()).toEqual(antes)
})

test("API rejeita entrada inválida e confirma reenvios com o mesmo corpo", async ({ request, caso }) => {
  const { telefone } = caso.pedido
  const invalida = await request.post("/api/pedidos", { data: { nome: "Ana Teste", telefone: "abc", ...perfilTeste } })
  expect(invalida.status()).toBe(422)
  expect(await invalida.json()).toEqual({ campos: { telefone: "Informe um WhatsApp com DDD, por exemplo (11) 91234-5678." } })
  const ilegivel = await request.post("/api/pedidos", { data: "{" })
  expect(ilegivel.status()).toBe(400)
  for (const nome of [caso.pedido.nome, caso.outroNome]) {
    const resposta = await request.post("/api/pedidos", { data: { nome, telefone, ...perfilTeste } })
    expect(resposta.status()).toBe(200)
    expect(await resposta.json()).toEqual({ recebido: true })
  }
  expect(await caso.linhas()).toEqual([expect.objectContaining(caso.pedido)])
})

test("503 conserva o pedido para uma nova tentativa", async ({ page, caso }) => {
  await page.goto("/participar/meet-up-tech-sp")
  await page.getByLabel("Nome completo").fill(caso.pedido.nome)
  await page.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
  await page.route("**/api/pedidos/meet-up-tech-sp", route => route.fulfill({ status: 503, json: { erro: "indisponivel" } }), { times: 1 })
  const enviar = page.getByRole("button", { name: "Enviar pedido" })
  await preencherPerfil(page)
  await enviar.click()
  await expect(page.locator("form").getByRole("alert")).toHaveText("Não foi possível guardar seu pedido. Tente enviar novamente.")
  await enviar.click()
  await expect(page.getByText(confirmacao, { exact: true })).toBeVisible()
})

test("mostra o erro junto ao WhatsApp no desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/participar/meet-up-tech-sp")
  await page.getByLabel("Nome completo").fill("Ana Teste")
  const campo = page.getByLabel("WhatsApp com DDD")
  await campo.fill("abc")
  await preencherPerfil(page)
  await page.getByRole("button", { name: "Enviar pedido" }).click()
  await expect(campo).toHaveAccessibleDescription("Informe um WhatsApp com DDD, por exemplo (11) 91234-5678.")
  await expect(campo).toBeFocused()
})

test("mostra que o pedido está em envio antes de receber a confirmação", async ({ page, caso }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const resposta = Promise.withResolvers<void>()
  await page.route("**/api/pedidos/meet-up-tech-sp", async rota => {
    if (rota.request().method() === "POST") await resposta.promise
    await rota.continue()
  })
  try {
    await page.goto("/participar/meet-up-tech-sp")
    await page.getByLabel("Nome completo").fill(caso.pedido.nome)
    await page.getByLabel("WhatsApp com DDD").fill(caso.pedido.telefone)
    await preencherPerfil(page)
    await page.getByRole("button", { name: "Enviar pedido" }).click()
    const envio = page.getByRole("button", { name: "Enviando pedido…" })
    await expect(envio).toBeDisabled()
    await expect(envio.locator('img[src="/icon.svg"]')).toHaveCount(1)
    await expect(envio.locator(".indicador-espera")).toHaveCSS("animation-duration", "1.2s")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(envio.locator(".indicador-espera")).toHaveCSS("animation-name", "none")
  } finally {
    resposta.resolve()
  }
  await expect(page.getByText(confirmacao, { exact: true })).toBeVisible()
})
