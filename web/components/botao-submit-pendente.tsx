"use client"

import type { ComponentProps, ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"
import { IndicadorEspera } from "@/components/ui/indicador-espera"

type Props = Omit<ComponentProps<typeof Button>, "asChild" | "children"> & {
  rotulo: ReactNode
  durante: string
}

export function BotaoSubmitPendente({ rotulo, durante, disabled, type = "submit", ...props }: Props) {
  const { pending } = useFormStatus()
  return <>
    <Button {...props} type={type} disabled={disabled || pending} aria-busy={pending || undefined}>
      {pending ? <>{durante} <IndicadorEspera /></> : rotulo}
    </Button>
    <span className="sr-only" role="status">{pending ? durante : ""}</span>
  </>
}
