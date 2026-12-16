import { ExternalLink, UserRound } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { Perfil } from "@/lib/entrada"

export default function PerfilPedido({ nome, perfil }: { nome: string; perfil: Perfil }) {
  return <Dialog>
    <DialogTrigger asChild>
      <button type="button" className="abrir-perfil" aria-label={`Ver perfil de ${nome}`}>
        <UserRound aria-hidden size={15} /> Ver perfil
      </button>
    </DialogTrigger>
    <DialogContent className="historico-pedido">
      <DialogTitle>{nome}</DialogTitle>
      <DialogDescription>Dados informados no pedido de entrada</DialogDescription>
      <dl className="perfil-pedido">
        {perfil.atuacao && <><dt>Atuação ou cargo</dt><dd>{perfil.atuacao}</dd></>}
        {perfil.situacoes && <><dt>Situação profissional</dt><dd>{perfil.situacoes.join(" · ")}</dd></>}
        {perfil.linkedin && <><dt>LinkedIn</dt><dd>
          <a href={perfil.linkedin} target="_blank" rel="noopener noreferrer">Ver LinkedIn <ExternalLink size={16} /></a>
        </dd></>}
        {perfil.instagram && <><dt>Instagram</dt><dd>
          <a href={`https://www.instagram.com/${perfil.instagram}/`} target="_blank" rel="noopener noreferrer">@{perfil.instagram} <ExternalLink size={16} /></a>
        </dd></>}
      </dl>
    </DialogContent>
  </Dialog>
}
