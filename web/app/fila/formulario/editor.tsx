import { LockKeyhole } from "lucide-react"
import { Label } from "@/components/ui/label"
import { atuacoes, camposConfiguraveis, modos, rotulos, situacoesProfissionais, type Regras } from "@/lib/campos"

const nomes = { obrigatorio: "Obrigatório", opcional: "Opcional", oculto: "Oculto" }

export default function EditorCampos({ iniciais, unico, disabled }: {
  iniciais: Regras; unico: boolean; disabled: boolean
}) {
  return <fieldset className="editor-campos" disabled={disabled}>
    <legend>Campos do formulário</legend>
    <p>{unico ? "As mudanças valem para o link único. As divulgações já criadas mantêm seus próprios campos."
      : "Estas escolhas valem apenas para esta divulgação e seu QR."}</p>
    {["Nome completo", "WhatsApp com DDD"].map(nome => <div className="regra-campo" key={nome}>
      <strong>{nome}</strong><span><LockKeyhole aria-hidden size={14} /> Obrigatório</span>
    </div>)}
    {camposConfiguraveis.map(campo => <div className="regra-campo" key={campo}>
      <Label htmlFor={"regra-" + campo}>{rotulos[campo]}</Label>
      <select id={"regra-" + campo} name={"regra-" + campo} data-slot="input" defaultValue={iniciais[campo]}>
        {modos.map(modo => <option key={modo} value={modo}>{nomes[modo]}</option>)}
      </select>
      {(campo === "situacoes" || campo === "atuacao") && <details>
        <summary>{campo === "situacoes" ? "Opções de seleção múltipla" : "Opções de seleção única"}</summary>
        <p>{(campo === "situacoes" ? situacoesProfissionais : atuacoes).join(" · ")}</p>
      </details>}
    </div>)}
  </fieldset>
}
