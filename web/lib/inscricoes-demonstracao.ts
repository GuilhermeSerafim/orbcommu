import "server-only"
import { getPool } from "./db"
import type { Inscricao } from "./demonstracao"

export async function registrarInscricao(i: Inscricao): Promise<void> {
  const historica = i.interesse === "demonstracao" || i.interesse === "edicao"
  const sql = historica
    ? `insert into orbcommu.inscricoes_demonstracao (canal, contato, interesse)
       values ($1, $2, $3) on conflict (canal, contato) do nothing`
    : `insert into orbcommu.inscricoes_planos (canal, contato, plano)
       values ($1, $2, $3) on conflict do nothing`
  await getPool().query(sql, [i.canal, i.contato, i.interesse])
}
