import { QueryClient, keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api, ErroApi } from '../api/cliente';
import type {
  FiltroEscalonamentos,
  FiltroPiaps,
  FiltroReunioes,
  PaginaLista,
} from '../api/contrato';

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

function useListaPaginada<T>(
  chave: readonly unknown[],
  buscar: (cursor: number | undefined, sinal: AbortSignal) => Promise<PaginaLista<T>>,
) {
  return useInfiniteQuery({
    queryKey: chave,
    queryFn: ({ pageParam, signal }) => buscar(pageParam, signal),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (ultima) => ultima.proximo_cursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useReunioes(filtro: FiltroReunioes) {
  return useListaPaginada(['reunioes', filtro], (cursor, sinal) =>
    api.listarReunioes(filtro, cursor, sinal),
  );
}

export function usePiaps(filtro: FiltroPiaps) {
  return useListaPaginada(['piaps', filtro], (cursor, sinal) =>
    api.listarPiaps(filtro, cursor, sinal),
  );
}

export function useEscalonamentos(filtro: FiltroEscalonamentos) {
  return useListaPaginada(['escalonamentos', filtro], (cursor, sinal) =>
    api.listarEscalonamentos(filtro, cursor, sinal),
  );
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
