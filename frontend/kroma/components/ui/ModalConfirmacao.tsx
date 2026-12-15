"use client";

import { Botao } from "./Botao";
import { Modal } from "./Modal";

interface ModalConfirmacaoProps {
  aberto: boolean;
  titulo: string;
  descricao: string;
  textoConfirmar?: string;
  carregando?: boolean;
  aoCancelar: () => void;
  aoConfirmar: () => void;
}

export function ModalConfirmacao({
  aberto,
  titulo,
  descricao,
  textoConfirmar = "Confirmar",
  carregando = false,
  aoCancelar,
  aoConfirmar,
}: ModalConfirmacaoProps) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      aoFechar={aoCancelar}
      rodape={
        <>
          <Botao variante="secundario" onClick={aoCancelar} disabled={carregando}>
            Cancelar
          </Botao>
          <Botao variante="perigo" onClick={aoConfirmar} disabled={carregando}>
            {carregando ? "Processando..." : textoConfirmar}
          </Botao>
        </>
      }
    >
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>
        {descricao}
      </p>
    </Modal>
  );
}
