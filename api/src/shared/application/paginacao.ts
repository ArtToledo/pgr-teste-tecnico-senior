import { ErroDeParametroInvalido } from './erro-de-parametro-invalido';
import { type Medicao } from './medidor-da-requisicao.port';
import { lerTextoInformado } from './parametros';

export const LIMITE_MINIMO = 1;
export const LIMITE_MAXIMO = 100;

const SO_DIGITOS = /^[0-9]+$/;

export interface Paginacao {
  readonly limite: number;
  readonly cursor: number | null;
}

export interface Pagina<T> {
  readonly itens: readonly T[];
  readonly proximoCursor: number | null;
}

export interface ConsultaPaginada {
  readonly limite?: unknown;
  readonly cursor?: unknown;
}

export interface RespostaPaginada<T> {
  total: number;
  tempo_ms: number;
  consultas_sql: number;
  itens: readonly T[];
  proximo_cursor: number | null;
}

export function lerPaginacao(consulta: ConsultaPaginada, limitePadrao: number): Paginacao {
  return {
    limite: lerLimite(consulta.limite, limitePadrao),
    cursor: lerCursor(consulta.cursor),
  };
}

export function linhasABuscar(paginacao: Paginacao): number {
  return paginacao.limite + 1;
}

export function montarPagina<T>(
  linhas: readonly T[],
  paginacao: Paginacao,
  idDe: (linha: T) => number,
): Pagina<T> {
  const itens = linhas.slice(0, paginacao.limite);
  const haMais = linhas.length > paginacao.limite;

  return {
    itens,
    proximoCursor: haMais && itens.length > 0 ? idDe(itens[itens.length - 1]) : null,
  };
}

export function respostaPaginada<T>(pagina: Pagina<T>, medicao: Medicao): RespostaPaginada<T> {
  return {
    total: pagina.itens.length,
    tempo_ms: medicao.tempoMs,
    consultas_sql: medicao.consultasSql,
    itens: pagina.itens,
    proximo_cursor: pagina.proximoCursor,
  };
}

function lerLimite(valor: unknown, limitePadrao: number): number {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return limitePadrao;
  }

  const limite = Number(texto.trim());

  if (!SO_DIGITOS.test(texto.trim()) || limite < LIMITE_MINIMO || limite > LIMITE_MAXIMO) {
    throw new ErroDeParametroInvalido('limite inválido', {
      valor_recebido: texto,
      minimo: LIMITE_MINIMO,
      maximo: LIMITE_MAXIMO,
    });
  }

  return limite;
}

function lerCursor(valor: unknown): number | null {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return null;
  }

  const cursor = Number(texto.trim());

  if (!SO_DIGITOS.test(texto.trim()) || !Number.isSafeInteger(cursor)) {
    throw new ErroDeParametroInvalido('cursor inválido', { valor_recebido: texto });
  }

  return cursor;
}
