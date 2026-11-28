import Link from "next/link"
import { Button } from "@/components/ui/button"
import estilos from "./landing.module.css"

export function AcessoFree() {
  return <Button asChild className={estilos.botaoPlano}>
    <Link href="/entrar" prefetch={false}>Acessar o Free <span aria-hidden="true">→</span></Link>
  </Button>
}
