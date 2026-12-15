const URL_BASE_API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000";

export async function requisicaoApi<T>(
  caminho: string,
  opcoes: RequestInit = {},
): Promise<T> {
  const url = `${URL_BASE_API}${caminho.startsWith("/") ? caminho : `/${caminho}`}`;

  const resposta = await fetch(url, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      ...opcoes.headers,
    },
  });

  if (!resposta.ok) {
    const textoErro = await resposta.text();
    throw new Error(textoErro || `Erro HTTP ${resposta.status}`);
  }

  if (resposta.status === 204) {
    return undefined as T;
  }

  return (await resposta.json()) as T;
}
