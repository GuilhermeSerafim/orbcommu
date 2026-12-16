import Link from "next/link"
import { EsperaLink } from "@/components/espera-link"

export function NavegacaoEquipe({ atual, superadmin }: Readonly<{ atual: "fila" | "divulgacoes" | "equipe" | "formulario"; superadmin?: boolean }>) {
  return <nav aria-label="Área da comunidade" className="nav-equipe">
    <Link className="gap-1" href="/fila" aria-current={atual === "fila" ? "page" : undefined}>Fila de entrada <EsperaLink /></Link>
    <Link className="gap-1" href="/fila/divulgacoes" aria-current={atual === "divulgacoes" ? "page" : undefined}>Divulgações <EsperaLink /></Link>
    <Link className="gap-1" href="/fila/formulario" aria-current={atual === "formulario" ? "page" : undefined}>Link único <EsperaLink /></Link>
    {superadmin && <Link className="gap-1" href="/fila/equipe" aria-current={atual === "equipe" ? "page" : undefined}>Equipe <EsperaLink /></Link>}
  </nav>
}
