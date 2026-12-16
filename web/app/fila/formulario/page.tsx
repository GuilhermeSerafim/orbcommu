import { ExternalLink, LogOut } from "lucide-react"
import { notFound } from "next/navigation"
import { Cabecalho } from "@/components/cabecalho"
import { NavegacaoEquipe } from "@/components/navegacao-equipe"
import { Button } from "@/components/ui/button"
import { obterLinkUnico } from "@/lib/configuracao-formulario"
import { buscarFilaPublica, linkDeParticipacao } from "@/lib/filas-publicas"
import { sair } from "../../entrar/actions"
import { acessoDivulgacoes } from "../divulgacoes/acesso"
import { FormularioEvento } from "../divulgacoes/campos-evento"
import { salvarLinkUnico } from "./acoes"
import "../fila.css"
import "../divulgacoes/divulgacoes.css"

export const metadata = { title: "Link único · OrbCommu" }

export default async function PaginaFormulario() {
  const acesso = await acessoDivulgacoes()
  const fila = buscarFilaPublica(acesso.comunidade)
  if (!fila) notFound()
  const pagina = await obterLinkUnico(fila.slug)
  return <>
    <Cabecalho><form action={sair}><Button variant="ghost" className="header-action"><LogOut /> Sair</Button></form></Cabecalho>
    <main className="painel divulgacoes">
      <NavegacaoEquipe atual="formulario" superadmin={acesso.superadmin} />
      <header className="titulo-divulgacao">
        <div><span className="comunidade-id">{fila.cartaz.linhas.join(" ")}</span><h1>Link único</h1></div>
        <Button variant="outline" asChild>
          <a href={linkDeParticipacao(fila)} target="_blank" rel="noopener noreferrer">Ver formulário publicado <ExternalLink size={16} aria-hidden /></a>
        </Button>
      </header>
      <FormularioEvento unico somenteLeitura={acesso.perfil !== "operacao"}
        nome={pagina.titulo ?? fila.titulo} descricao={pagina.descricao} cor={pagina.cor} regras={pagina.campos}
        capa={pagina.capa ? "data:image/webp;base64," + pagina.capa.toString("base64") : undefined}
        salvar={salvarLinkUnico} />
    </main>
  </>
}
