type Parametro = string | number | boolean | undefined;

export function montarQuery(parametros: Record<string, Parametro>): string {
  const busca = new URLSearchParams();

  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor === undefined || valor === '') continue;
    busca.set(chave, String(valor));
  }

  const texto = busca.toString();

  return texto === '' ? '' : `?${texto}`;
}
