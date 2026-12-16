import { describe, expect, it } from "vitest"
import { corDoTexto, normalizarCor } from "../../lib/cor-evento"

describe("cor da divulgação", () => {
  it("normaliza o hexadecimal com ou sem #", () => {
    expect(normalizarCor("  Ffa342 ")).toBe("#ffa342")
    expect(normalizarCor("#00aB30")).toBe("#00ab30")
  })
  it.each(["red", "#fff", "#112233ff", "#ggg555", "#abcdef;display:none", "url(a)", "123 456"])(
    "rejeita a cor inválida %s", valor => expect(normalizarCor(valor)).toBeNull()
  )
  it.each([
    ["#ffffff", "#000000"], ["#ffb72a", "#000000"], ["#0000ff", "#ffffff"],
    ["#000000", "#ffffff"], ["#757575", "#ffffff"], ["#767676", "#000000"],
  ])("escolhe o texto de maior contraste para %s", (cor, texto) => expect(corDoTexto(cor)).toBe(texto))
})
