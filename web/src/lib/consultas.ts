import {
  QueryClient,
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import { api, ErroApi } from '../api/cliente';
import type {
  Escalonamento,
  FiltroEscalonamentos,
  FiltroPiaps,
  FiltroReunioes,
  PaginaLista,
  Piap,
  ReuniaoListada,
} from '../api/contrato';
import type { Paginacao } from './paginacao';

export function criarClienteDeConsultas(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        staleTime: 30_000,
        retry: (falhas, erro) => !(erro instanceof ErroApi && erro.doCliente) && falhas < 1,
      },
    },
  });
}

type Buscar<T> = (
  limite: number | undefined,
  cursor: number | undefined,
  sinal: AbortSignal,
) => Promise<PaginaLista<T>>;

function opcoesDaPagina<T>(
  chave: readonly unknown[],
  buscar: Buscar<T>,
  limite: number | undefined,
  cursor: number | undefined,
) {
  return queryOptions({
    queryKey: [...chave, limite ?? null, cursor ?? null],
    queryFn: ({ signal }) => buscar(limite, cursor, signal),
  });
}

function usePaginaDaLista<T>(chave: readonly unknown[], buscar: Buscar<T>, paginacao: Paginacao) {
  const cliente = useQueryClient();
  const { limite } = paginacao;
  const consulta = useQuery({
    ...opcoesDaPagina(chave, buscar, limite, paginacao.pagina?.cursor),
    placeholderData: keepPreviousData,
  });
  const proximo = consulta.isPlaceholderData ? null : (consulta.data?.proximo_cursor ?? null);
  const proxima = useMemo(
    () => (proximo === null ? undefined : opcoesDaPagina(chave, buscar, limite, proximo)),
    [chave, buscar, limite, proximo],
  );

  useEffect(() => {
    if (proxima !== undefined) void cliente.query(proxima).catch(() => undefined);
  }, [cliente, proxima]);

  return consulta;
}

export function useReunioes(filtro: FiltroReunioes, paginacao: Paginacao) {
  const chave = useMemo(() => ['reunioes', filtro], [filtro]);
  const buscar = useCallback<Buscar<ReuniaoListada>>(
    (limite, cursor, sinal) => api.listarReunioes(filtro, { limite, cursor }, sinal),
    [filtro],
  );

  return usePaginaDaLista(chave, buscar, paginacao);
}

export function usePiaps(filtro: FiltroPiaps, paginacao: Paginacao) {
  const chave = useMemo(() => ['piaps', filtro], [filtro]);
  const buscar = useCallback<Buscar<Piap>>(
    (limite, cursor, sinal) => api.listarPiaps(filtro, { limite, cursor }, sinal),
    [filtro],
  );

  return usePaginaDaLista(chave, buscar, paginacao);
}

export function useEscalonamentos(filtro: FiltroEscalonamentos, paginacao: Paginacao) {
  const chave = useMemo(() => ['escalonamentos', filtro], [filtro]);
  const buscar = useCallback<Buscar<Escalonamento>>(
    (limite, cursor, sinal) => api.listarEscalonamentos(filtro, { limite, cursor }, sinal),
    [filtro],
  );

  return usePaginaDaLista(chave, buscar, paginacao);
}

export function useResumoDaReuniao(id: number) {
  return useQuery({
    queryKey: ['resumo', id],
    queryFn: ({ signal }) => api.resumoDaReuniao(id, signal),
  });
}

export function useDashboard(plantaId: number, dias: number | undefined) {
  return useQuery({
    queryKey: ['dashboard', plantaId, dias],
    queryFn: ({ signal }) => api.dashboard(plantaId, dias, signal),
    placeholderData: keepPreviousData,
  });
}
