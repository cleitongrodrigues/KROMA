"use client";

import { Botao } from "./Botao";

interface ToastProps {
  titulo: string;
  mensagem: string;
  tipo?: "sucesso" | "erro" | "info";
  aoFechar: () => void;
}

export function Toast({
  titulo,
  mensagem,
  tipo = "info",
  aoFechar,
}: ToastProps) {
  const classeTipo =
    tipo === "sucesso"
      ? "toast-sucesso"
      : tipo === "erro"
        ? "toast-erro"
        : "";

  return (
    <div className={`toast-kroma ${classeTipo}`.trim()} role="alert">
      <div>
        <div className="toast-titulo">{titulo}</div>
        <div className="toast-mensagem">{mensagem}</div>
      </div>
      <Botao variante="icone" onClick={aoFechar} aria-label="Fechar aviso">
        ✕
      </Botao>
    </div>
  );
}
