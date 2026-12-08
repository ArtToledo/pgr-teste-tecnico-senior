import { lerInteiroPositivo } from './filtros';
import { LIMITES_DE_PAGINA } from './opcoes-de-filtro';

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

interface EstadoDaPagina {
  anteriores: number[];
  tamanho?: number;
}

function lerPilha(estado: unknown, numero: number): Pick<Pagina, 'anteriores' | 'tamanho'> {
  if (typeof estado !== 'object' || estado === null) return { anteriores: [], tamanho: undefined };

  const { anteriores, tamanho } = estado as Record<string, unknown>;
  const pilhaValida =
    Array.isArray(anteriores) &&
    anteriores.length <= numero - 2 &&
    anteriores.every((cursor) => Number.isSafeInteger(cursor) && (cursor as number) > 0);
  const tamanhoValido = Number.isSafeInteger(tamanho) && (tamanho as number) > 0;

  return {
    anteriores: pilhaValida ? (anteriores as number[]) : [],
    tamanho: tamanhoValido ? (tamanho as number) : undefined,
  };
}

export function lerLimite(texto: string | null): number | undefined {
  const limite = lerInteiroPositivo(texto);

  return limite !== undefined && LIMITES_DE_PAGINA.includes(limite) ? limite : undefined;
}

export function lerPaginacao(busca: URLSearchParams, estado: unknown): Paginacao {
  const numero = lerInteiroPositivo(busca.get('pagina'));
  const cursor = lerInteiroPositivo(busca.get('cursor'));

  return {
    limite: lerLimite(busca.get('limite')),
    pagina:
      numero === undefined || numero < 2 || cursor === undefined
        ? undefined
        : { numero, cursor, ...lerPilha(estado, numero) },
  };
}

export function parametrosDaPaginacao(paginacao: Paginacao): Record<string, number | undefined> {
  return {
    limite: paginacao.limite,
    pagina: paginacao.pagina?.numero,
    cursor: paginacao.pagina?.cursor,
  };
}

export function estadoDaPaginacao(paginacao: Paginacao): EstadoDaPagina | null {
  const { pagina } = paginacao;
  if (pagina === undefined) return null;

  return pagina.tamanho === undefined
    ? { anteriores: [...pagina.anteriores] }
    : { anteriores: [...pagina.anteriores], tamanho: pagina.tamanho };
}

export function numeroDaPagina(paginacao: Paginacao): number {
  return paginacao.pagina?.numero ?? 1;
}

export function proximaPagina(
  paginacao: Paginacao,
  cursor: number,
  itensNaPagina: number,
): Paginacao {
  const { pagina } = paginacao;

  return {
    limite: paginacao.limite,
    pagina: {
      numero: numeroDaPagina(paginacao) + 1,
      cursor,
      anteriores: pagina === undefined ? [] : [...pagina.anteriores, pagina.cursor],
      tamanho: itensNaPagina,
    },
  };
}

export function anteriorVoltaAoInicio(paginacao: Paginacao): boolean {
  const { pagina } = paginacao;

  return pagina !== undefined && pagina.numero > 2 && pagina.anteriores.length === 0;
}

export function paginaAnterior(paginacao: Paginacao): Paginacao {
  const { pagina } = paginacao;
  const cursor = pagina?.anteriores.at(-1);
  if (pagina === undefined || cursor === undefined) return { limite: paginacao.limite };

  return {
    limite: paginacao.limite,
    pagina: {
      numero: pagina.numero - 1,
      cursor,
      anteriores: pagina.anteriores.slice(0, -1),
      tamanho: pagina.tamanho,
    },
  };
}

function pilhaCoerente(pagina: Pagina): boolean {
  return pagina.tamanho !== undefined && pagina.anteriores.length === pagina.numero - 2;
}

export function faixaDeItens(
  paginacao: Paginacao,
  itensNaPagina: number,
  temProxima: boolean,
): FaixaDeItens | undefined {
  if (itensNaPagina === 0) return undefined;

  const { pagina } = paginacao;
  if (pagina === undefined) return { inicio: 1, fim: itensNaPagina };
  if (!pilhaCoerente(pagina)) return undefined;

  const tamanho = paginacao.limite ?? (temProxima ? itensNaPagina : pagina.tamanho);
  if (tamanho === undefined) return undefined;

  const inicio = (pagina.numero - 1) * tamanho + 1;

  return { inicio, fim: inicio + itensNaPagina - 1 };
}
