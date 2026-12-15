"use client";

import type { InputHTMLAttributes } from "react";

interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo?: string;
  ajuda?: string;
  erro?: string;
  obrigatorio?: boolean;
}

export function CampoTexto({
  rotulo,
  ajuda,
  erro,
  obrigatorio = false,
  id,
  className = "",
  ...props
}: CampoTextoProps) {
  return (
    <div className="campo-grupo">
      {rotulo && (
        <label className="campo-rotulo" htmlFor={id}>
          {rotulo}
          {obrigatorio && <span className="campo-obrigatorio">*</span>}
        </label>
      )}
      <input
        id={id}
        className={`campo-texto ${className}`.trim()}
        required={obrigatorio}
        {...props}
      />
      {erro ? (
        <span className="campo-erro">{erro}</span>
      ) : ajuda ? (
        <span className="campo-ajuda">{ajuda}</span>
      ) : null}
    </div>
  );
}
