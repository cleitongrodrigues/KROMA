import type { ReactNode } from "react";

interface CartaoProps {
  titulo?: string;
  subtitulo?: string;
  acaoCabecalho?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Cartao({
  titulo,
  subtitulo,
  acaoCabecalho,
  className = "",
  children,
}: CartaoProps) {
  return (
    <section className={`cartao-painel ${className}`.trim()}>
      {(titulo || subtitulo || acaoCabecalho) && (
        <header className="cartao-cabecalho">
          <div>
            {titulo && <h3 className="cartao-titulo">{titulo}</h3>}
            {subtitulo && <p className="cartao-subtitulo">{subtitulo}</p>}
          </div>
          {acaoCabecalho}
        </header>
      )}
      {children}
    </section>
  );
}
