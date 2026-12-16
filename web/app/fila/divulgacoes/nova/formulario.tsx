"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarDays } from "lucide-react"
import { DayPicker, type DateRange } from "react-day-picker"
import { ptBR } from "react-day-picker/locale"
import "react-day-picker/style.css"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mostrarDia } from "@/lib/periodo-divulgacao"
import { criar } from "../acoes"
import { FormularioEvento } from "../campos-evento"
import type { Regras } from "@/lib/campos"

function diaLocal(data?: Date) {
  if (!data) return ""
  return [String(data.getFullYear()), String(data.getMonth() + 1).padStart(2,"0"), String(data.getDate()).padStart(2,"0")].join("-")
}

export default function CriarDivulgacao({ id, hoje, regras }: Readonly<{ id: string; hoje: string; regras: Regras }>) {
  const router = useRouter()
  const [periodo, selecionar] = useState<DateRange>()
  const [aberto, abrir] = useState(false)
  const [nome, setNome] = useState("")
  const primeiro = diaLocal(periodo?.from)
  const ultimo = diaLocal(periodo?.to || periodo?.from)
  const dataHoje = new Date(hoje + "T12:00:00")
  let rotulo = "Selecionar período"
  if (primeiro) rotulo = primeiro === ultimo ? mostrarDia(primeiro) : mostrarDia(primeiro) + " — " + mostrarDia(ultimo)
  return <FormularioEvento nome={nome} regras={regras} salvar={async dados => {
    if (!primeiro) { abrir(true); return "Selecione o período da divulgação." }
    const mensagem = await criar(id, nome, primeiro, ultimo, dados)
    if (!mensagem) router.replace("/fila/divulgacoes/" + id)
    return mensagem
  }}>
    <div className="campo"><Label htmlFor="evento-nome">Nome do evento</Label>
      <Input id="evento-nome" name="nome" placeholder="Ex.: Workshop de IA" required maxLength={100}
        value={nome} onChange={e => setNome(e.target.value)} /></div>
    <div className="campo"><Label id="periodo-label" htmlFor="periodo">Período da divulgação</Label>
      <Button id="periodo" type="button" variant="outline" aria-labelledby="periodo-label" aria-describedby="valor-periodo" aria-expanded={aberto}
        onClick={() => abrir(!aberto)}><CalendarDays /><span id="valor-periodo">{rotulo}</span></Button>
      {aberto && <div className="calendario-edicao"><DayPicker mode="range" locale={ptBR} today={dataHoje}
        selected={periodo} onSelect={selecionar} defaultMonth={periodo?.from || dataHoje} startMonth={dataHoje} disabled={{ before: dataHoje }} />
        <Button type="button" variant="outline" disabled={!primeiro} onClick={() => abrir(false)}>Aplicar período</Button></div>}
      <small>Datas de São Paulo, incluindo o último dia.</small></div>
  </FormularioEvento>
}
