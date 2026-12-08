export interface Pagina {
  numero: number;
  cursor: number;
  anteriores: readonly number[];
  tamanho: number | undefined;
}

export interface Paginacao {
  limite?: number | undefined;
  pagina?: Pagina | undefined;
}

export interface FaixaDeItens {
  inicio: number;
  fim: number;
}

const naoFeito = (...argumentos: unknown[]): never => {
  throw new Error(`nao implementado (${String(argumentos.length)} argumentos)`);
};

export function lerPaginacao(busca: URLSearchParams, estado: unknown): Paginacao {
  return naoFeito(busca, estado);
}

export function parametrosDaPaginacao(paginacao: Paginacao): Record<string, number | undefined> {
  return naoFeito(paginacao);
}

export function estadoDaPaginacao(paginacao: Paginacao): unknown {
  return naoFeito(paginacao);
}

export function numeroDaPagina(paginacao: Paginacao): number {
  return naoFeito(paginacao);
}

export function proximaPagina(
  paginacao: Paginacao,
  cursor: number,
  itensNaPagina: number,
): Paginacao {
  return naoFeito(paginacao, cursor, itensNaPagina);
}

export function paginaAnterior(paginacao: Paginacao): Paginacao {
  return naoFeito(paginacao);
}

export function anteriorVoltaAoInicio(paginacao: Paginacao): boolean {
  return naoFeito(paginacao);
}

export function faixaDeItens(
  paginacao: Paginacao,
  itensNaPagina: number,
  temProxima: boolean,
): FaixaDeItens | undefined {
  return naoFeito(paginacao, itensNaPagina, temProxima);
}
