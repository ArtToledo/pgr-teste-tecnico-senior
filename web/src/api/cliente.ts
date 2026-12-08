import type {
  Dashboard,
  FiltroEscalonamentos,
  FiltroPiaps,
  FiltroReunioes,
  PaginaEscalonamentos,
  PaginaPiaps,
  PaginaReunioes,
  ResumoReuniao,
} from './contrato';
import { montarQuery } from '../lib/query';

const BASE = '/api';

export interface PedidoDePagina {
  limite?: number | undefined;
  cursor?: number | undefined;
}

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }

  get doCliente(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}

export function mensagemDoCorpo(status: number, corpo: unknown): string {
  if (typeof corpo === 'object' && corpo !== null && 'erro' in corpo) {
    const { erro } = corpo;
    if (typeof erro === 'string' && erro.trim() !== '') return erro;
  }

  return `A API respondeu ${status} sem mensagem de erro.`;
}

async function lerCorpo(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  if (texto === '') return null;

  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return null;
  }
}

async function obter<T>(caminho: string, sinal?: AbortSignal): Promise<T> {
  let resposta: Response;

  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      headers: { accept: 'application/json' },
      signal: sinal,
    });
  } catch (causa) {
    if (causa instanceof DOMException && causa.name === 'AbortError') throw causa;
    throw new ErroApi(0, 'Não foi possível falar com a API. Ela está no ar?');
  }

  const corpo = await lerCorpo(resposta);

  if (!resposta.ok) {
    throw new ErroApi(resposta.status, mensagemDoCorpo(resposta.status, corpo));
  }

  if (corpo === null) {
    throw new ErroApi(resposta.status, 'A API respondeu sem um JSON válido.');
  }

  return corpo as T;
}

export const api = {
  listarReunioes: (filtro: FiltroReunioes, pagina: PedidoDePagina, sinal?: AbortSignal) =>
    obter<PaginaReunioes>(`/reunioes${montarQuery({ ...filtro, ...pagina })}`, sinal),

  resumoDaReuniao: (id: number, sinal?: AbortSignal) =>
    obter<ResumoReuniao>(`/reunioes/${id}/resumo`, sinal),

  dashboard: (plantaId: number, dias: number | undefined, sinal?: AbortSignal) =>
    obter<Dashboard>(`/dashboard/${plantaId}${montarQuery({ dias })}`, sinal),

  listarPiaps: (filtro: FiltroPiaps, pagina: PedidoDePagina, sinal?: AbortSignal) =>
    obter<PaginaPiaps>(`/piaps${montarQuery({ ...filtro, ...pagina })}`, sinal),

  listarEscalonamentos: (
    filtro: FiltroEscalonamentos,
    pagina: PedidoDePagina,
    sinal?: AbortSignal,
  ) =>
    obter<PaginaEscalonamentos>(`/escalonamentos${montarQuery({ ...filtro, ...pagina })}`, sinal),
};
