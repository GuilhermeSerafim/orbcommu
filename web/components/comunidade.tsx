import { MapPin } from "lucide-react"
import Image from "next/image"
import type { ReactNode } from "react"
import { Cabecalho } from "@/components/cabecalho"
import { estiloEvento } from "@/lib/cor-evento"
import type { FilaPublica } from "@/lib/filas-publicas"

export function EntradaLayout({ children, fila, capa, cor }: Readonly<{
  children: ReactNode; fila: FilaPublica; capa?: { src: string; alt: string }; cor?: string | null
}>) {
  const pagina = <>
    <Cabecalho />
    <main className="entrada-layout">
      {capa ? <aside className="capa-divulgacao">
        <img src={capa.src} alt={capa.alt} />
      </aside> : <CartazComunidade cartaz={fila.cartaz} />}
      <div className="entrada-conteudo">{children}</div>
    </main>
  </>
  return cor ? <div className="pagina-evento" data-cor-evento={cor} style={estiloEvento(cor)}>
    {pagina}
  </div> : pagina
}

export function CartazComunidade({ cartaz }: { cartaz: FilaPublica["cartaz"] }) {
  return <aside className="cartaz" aria-label={`${cartaz.linhas.join(" ")}, ${cartaz.categoria}, ${cartaz.local}`}>
    <div className="cartaz-titulo" aria-hidden="true">
      <span className="cartaz-categoria">{cartaz.categoria}</span>
      <span className="nome-comunidade">{cartaz.linhas.map((linha, indice) =>
        <span key={linha}>{indice > 0 && <br />}{linha}</span>
      )}<span className="ponto">.</span></span>
    </div>
    <div className="cartaz-foto">
      <Image src={cartaz.foto} alt={cartaz.descricaoFoto} placeholder="blur"
        fill sizes="(max-width: 660px) 46vw, (max-width: 780px) 300px, (max-width: 1280px) 46vw, 580px" />
    </div>
    <div className="cartaz-legenda">
      <span><MapPin aria-hidden="true" size={15} /> {cartaz.local}</span>
    </div>
  </aside>
}
