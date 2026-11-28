import { SimboloOrbCommu } from "@/components/marca-orbcommu"

export function IndicadorEspera({ tamanho = 16 }: { tamanho?: 16 | 24 }) {
  return <span className="indicador-espera" data-tamanho={tamanho} aria-hidden="true">
    <SimboloOrbCommu />
  </span>
}
