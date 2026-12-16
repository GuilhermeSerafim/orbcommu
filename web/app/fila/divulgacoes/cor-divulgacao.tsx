"use client"

import { Check, Pipette } from "lucide-react"
import { corDoTexto, normalizarCor } from "@/lib/cor-evento"

const paleta = [
  ["Violeta", "#584ac8"], ["Azul", "#2360df"], ["Verde", "#007966"],
  ["Amarelo", "#ffb72a"], ["Rosa", "#c52b68"],
] as const

type Props = { valor: string; escolher: (cor: string) => void }

export function CorDivulgacao({ valor, escolher }: Props) {
  const cor = normalizarCor(valor)
  return <fieldset className="cor-divulgacao">
    <legend>Cor de destaque</legend>
    <div className="opcoes-cor">
      <div className="paleta-evento">
        {paleta.map(([nome, hex]) =>
          <button key={hex} type="button" title={nome} aria-label={nome}
            aria-pressed={cor === hex} onClick={() => escolher(hex)}>
            <span style={{ backgroundColor: hex, color: corDoTexto(hex) }}>
              {cor === hex && <Check aria-hidden size={17} strokeWidth={3} />}
            </span>
          </button>
        )}
      </div>
      <div className="cor-livre">
        <label title="Escolher outra cor">
          <Pipette aria-hidden size={18} />
          <input type="color" aria-label="Escolher outra cor" value={cor ?? "#584ac8"}
            onChange={e => escolher(e.target.value)} />
        </label>
        <input type="text" name="cor" aria-label="Código hexadecimal" placeholder="#584AC8"
          autoComplete="off" spellCheck={false} value={valor}
          onChange={e => escolher(e.target.value)} />
      </div>
    </div>
    {valor ? <button className="restaurar-cor" type="button" onClick={() => escolher("")}>
      Restaurar cor padrão
    </button> : <small>Escolha uma cor ou cole o código da sua marca.</small>}
  </fieldset>
}
