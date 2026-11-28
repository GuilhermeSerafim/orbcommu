"use client"

import { useLinkStatus } from "next/link"
import { IndicadorEspera } from "@/components/ui/indicador-espera"

export function EsperaLink() {
  const { pending } = useLinkStatus()
  return <>
    <span className="inline-flex size-4 shrink-0" aria-hidden="true">{pending && <IndicadorEspera />}</span>
    <span className="sr-only" role="status">{pending ? "Carregando…" : ""}</span>
  </>
}
