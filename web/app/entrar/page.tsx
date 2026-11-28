import { ArrowRight } from "lucide-react"
import { Cabecalho } from "@/components/cabecalho"
import { BotaoSubmitPendente } from "@/components/botao-submit-pendente"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { entrar } from "./actions"
import { metadadosDeCompartilhamento } from "@/lib/compartilhamento"
import { BotaoSolicitarAcesso, InscricaoProvider } from "../organizadores/inscricao"

export const metadata = metadadosDeCompartilhamento({
  caminho: "/entrar", titulo: "Entrar · OrbCommu",
  descricao: "Acesse o painel da sua comunidade com sua conta de equipe.",
})

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams
  return <>
    <Cabecalho />
    <main className="login formulario-area">
      <h1>Entrar no OrbCommu</h1>
      <form action={entrar} className="formulario">
        <div className="campo">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" placeholder="seu@email.com" autoComplete="username" required />
        </div>
        <div className="campo">
          <Label htmlFor="senha">Senha</Label>
          <Input id="senha" name="senha" type="password" autoComplete="current-password" required />
        </div>
        {erro && <p className="aviso-erro" role="alert">Não foi possível entrar. Confira seu e-mail e sua senha.</p>}
        <BotaoSubmitPendente className="acao-principal" rotulo={<>Entrar <ArrowRight aria-hidden="true" /></>} durante="Entrando…" />
      </form>
      <div className="ativacao-free">
        <p>Sua organização ainda não tem acesso?</p>
        <InscricaoProvider><BotaoSolicitarAcesso plano="Free" /></InscricaoProvider>
      </div>
    </main>
  </>
}
