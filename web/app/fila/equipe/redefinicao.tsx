"use client"

import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { IndicadorEspera } from "@/components/ui/indicador-espera"
import { redefinir } from "./acoes"

export default function Redefinicao({ id, email }: { id: string; email: string }) {
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [resultado, setResultado] = useState<{ senha: string } | { erro: string }>()
  const emAndamento = useRef(false)
  async function gerar() {
    if (emAndamento.current) return
    emAndamento.current = true
    setOcupado(true)
    try { setResultado(await redefinir(id)) }
    catch { setResultado({ erro: "A conexão foi interrompida. Confira o acesso antes de tentar novamente." }) }
    finally {
      emAndamento.current = false
      setOcupado(false)
      setConfirmar(false)
    }
  }
  return <div className="campo">
    <span className="sr-only" role="status">{ocupado ? "Gerando senha…" : ""}</span>
    {resultado && ("senha" in resultado
      ? <div role="status"><p>Copie a senha temporária de {email}.</p><code>{resultado.senha}</code>{" "}
          <Button variant="ghost" onClick={() => setResultado(undefined)}>Ocultar</Button></div>
      : <p role="alert">{resultado.erro}</p>)}
    {confirmar ? <div><p>Redefinir a senha de {email} encerra o acesso atual ao painel.</p>
      <Button disabled={ocupado} onClick={gerar}>
        {ocupado ? <>Gerando senha… <IndicadorEspera /></> : "Gerar senha temporária"}
      </Button>{" "}
      <Button disabled={ocupado} variant="ghost" onClick={() => setConfirmar(false)}>Cancelar</Button></div>
      : (!resultado || "erro" in resultado) && <Button variant="outline" onClick={() => setConfirmar(true)}>Redefinir senha</Button>}
  </div>
}
