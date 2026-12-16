import { afterEach, expect, it, vi } from "vitest"
import { metadadosFormulario } from "../../lib/compartilhar-formulario"

const { cabecalhos } = vi.hoisted(() => ({ cabecalhos: new Headers() }))
vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({ headers: async () => cabecalhos }))

afterEach(() => vi.unstubAllEnvs())

it.each([
  ["orbcommu.onrender.com", "http", "https://orbcommu.onrender.com"],
  ["127.0.0.1:4174", "http", "http://127.0.0.1:4174"],
  ["localhost:3000", "https", "https://localhost:3000"],
  ["localhost.exemplo.test", "http", "https://orbcommu.vercel.app"],
])("gera a URL da capa para %s via %s", async (host, protocolo, origem) => {
  for (const nome of ["VERCEL", "RENDER", "VERCEL_URL", "NEXT_PUBLIC_SITE_URL"]) vi.stubEnv(nome, "")
  cabecalhos.set("host", host)
  cabecalhos.set("x-forwarded-proto", protocolo)
  const meta = await metadadosFormulario("/participar/teste", "Teste", "Comunidade", Buffer.from("capa"))
  expect(meta.openGraph?.images).toEqual([expect.stringContaining(origem + "/participar/teste/capa?v=")])
  expect(meta.twitter?.images).toEqual(meta.openGraph?.images)
})
