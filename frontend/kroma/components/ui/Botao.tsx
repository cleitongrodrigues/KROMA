"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type VarianteBotao = "primario" | "secundario" | "perigo" | "icone";

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao;
  compacto?: boolean;
  children: ReactNode;
}

export function Botao({
  variante = "primario",
  compacto = false,
  className = "",
  type = "button",
  children,
  ...props
}: BotaoProps) {
  const classes = [
    "botao",
    `botao-${variante}`,
    compacto ? "botao-compacto" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
