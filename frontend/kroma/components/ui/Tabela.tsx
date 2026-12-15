import type { ReactNode } from "react";

export interface ColunaTabela<T> {
  chave: string;
  titulo: string;
  largura?: string;
  renderizar: (item: T) => ReactNode;
}

interface TabelaProps<T> {
  colunas: ColunaTabela<T>[];
  dados: T[];
  obterChave: (item: T) => string | number;
  mensagemVazia?: string;
  aoClicarLinha?: (item: T) => void;
}

export function Tabela<T>({
  colunas,
  dados,
  obterChave,
  mensagemVazia = "Nenhum registro encontrado.",
  aoClicarLinha,
}: TabelaProps<T>) {
  return (
    <div className="tabela-container">
      <table className="tabela-kroma">
        <thead>
          <tr>
            {colunas.map((col) => (
              <th key={col.chave} style={col.largura ? { width: col.largura } : undefined}>
                {col.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dados.length === 0 ? (
            <tr>
              <td colSpan={colunas.length} className="tabela-vazia">
                {mensagemVazia}
              </td>
            </tr>
          ) : (
            dados.map((item) => (
              <tr
                key={obterChave(item)}
                onClick={aoClicarLinha ? () => aoClicarLinha(item) : undefined}
                style={aoClicarLinha ? { cursor: "pointer" } : undefined}
              >
                {colunas.map((col) => (
                  <td key={col.chave}>{col.renderizar(item)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
