"use client";

import type { SelectHTMLAttributes } from "react";

export interface OpcaoSeletor {
  valor: string;
  rotulo: string;
}

interface SeletorProps extends SelectHTMLAttributes<HTMLSelectElement> {
  rotulo?: string;
  opcoes: OpcaoSeletor[];
  obrigatorio?: boolean;
  placeholder?: string;
}

export function Seletor({
  rotulo,
  opcoes,
  obrigatorio = false,
  placeholder,
  id,
  ...props
}: SeletorProps) {
  return (
    <div className="campo-grupo">
      {rotulo && (
        <label className="campo-rotulo" htmlFor={id}>
          {rotulo}
          {obrigatorio && <span className="campo-obrigatorio">*</span>}
        </label>
      )}
      <div className="seletor-campo">
        <select
          id={id}
          className="seletor-nativo"
          required={obrigatorio}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </select>
        <span className="seletor-seta" aria-hidden="true">
          ▾
        </span>
      </div>
    </div>
  );
}
