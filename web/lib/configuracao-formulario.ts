import "server-only"
import type { Acesso } from "./acesso"
import { getPool } from "./db"
import { regrasBasicas, regrasMeetUp, regrasValidas, type Regras } from "./campos"
import { meetUpTechSP } from "./filas-publicas"
import type { Apresentacao } from "./divulgacoes"
import { uuidValido } from "./periodo-divulgacao"

export function conferirCampos(campos: unknown): Regras {
  if (!regrasValidas(campos)) throw new Error("Configuração do formulário inválida.")
  return campos
}

function padrao(comunidade: string) {
  return comunidade === meetUpTechSP.slug ? regrasMeetUp : regrasBasicas
}

export async function obterRegras(comunidade: string): Promise<Regras> {
  const { rows } = await getPool().query("select campos from orbcommu.formularios where comunidade = $1", [comunidade])
  return rows.length ? conferirCampos(rows[0].campos) : padrao(comunidade)
}

export async function obterRegrasEdicao(comunidade: string, id: string): Promise<Regras | "encerrada" | null> {
  if (!uuidValido(id)) return null
  const { rows } = await getPool().query(
    `select campos, (encerrada_em is not null or fim <= statement_timestamp()) as encerrada
     from orbcommu.divulgacoes where comunidade = $1 and id = $2`, [comunidade, id])
  if (!rows.length) return null
  return rows[0].encerrada ? "encerrada" : conferirCampos(rows[0].campos)
}

type LinkUnico = Pick<Apresentacao, "descricao" | "capa" | "cor"> & { titulo: string | null }

export async function obterLinkUnico(comunidade: string): Promise<LinkUnico & { campos: Regras }> {
  const { rows } = await getPool().query<LinkUnico & { campos: Regras }>(
    "select campos, titulo, descricao, capa, cor from orbcommu.formularios where comunidade = $1", [comunidade])
  if (!rows.length) return { campos: padrao(comunidade), titulo: null, descricao: null }
  return { ...rows[0], campos: conferirCampos(rows[0].campos) }
}

export async function salvarRegras(acesso: Acesso, regras: unknown, pagina?: LinkUnico) {
  if (acesso.tipo !== "operador" || acesso.perfil !== "operacao" || !regrasValidas(regras)) return false
  await getPool().query(
    `insert into orbcommu.formularios as f (comunidade, campos, titulo, descricao, capa, cor)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (comunidade) do update set campos = excluded.campos,
       titulo = case when $7 then excluded.titulo else f.titulo end,
       descricao = case when $7 then excluded.descricao else f.descricao end,
       capa = case when $8 then excluded.capa else f.capa end,
       cor = case when $9 then excluded.cor else f.cor end`,
    [acesso.comunidade, regras, pagina?.titulo, pagina?.descricao, pagina?.capa, pagina?.cor,
      !!pagina, pagina?.capa !== undefined, pagina?.cor !== undefined])
  return true
}
