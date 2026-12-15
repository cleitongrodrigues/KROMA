"use client";

import { useEffect, type ReactNode } from "react";
import { Botao } from "./Botao";

interface ModalProps {
  aberto: boolean;
  titulo: string;
  largo?: boolean;
  aoFechar: () => void;
  rodape?: ReactNode;
  children: ReactNode;
}

export function Modal({
  aberto,
  titulo,
  largo = false,
  aoFechar,
  rodape,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!aberto) return;
    function aoPressionarTecla(e: KeyboardEvent) {
      if (e.key === "Escape") aoFechar();
    }
    window.addEventListener("keydown", aoPressionarTecla);
    return () => window.removeEventListener("keydown", aoPressionarTecla);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div
        className={`modal-kroma ${largo ? "modal-kroma-largo" : ""}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-cabecalho">
          <h2 className="modal-titulo">{titulo}</h2>
          <Botao variante="icone" onClick={aoFechar} aria-label="Fechar modal">
            ✕
          </Botao>
        </header>

        <div className="modal-corpo">{children}</div>

        {rodape && <footer className="modal-rodape">{rodape}</footer>}
      </div>
    </div>
  );
}
