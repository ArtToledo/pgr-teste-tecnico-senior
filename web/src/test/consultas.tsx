import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';

export function novoClienteDeConsultas(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
}

export function comConsultas(conteudo: ReactNode, cliente = novoClienteDeConsultas()) {
  return {
    cliente,
    ...render(<QueryClientProvider client={cliente}>{conteudo}</QueryClientProvider>),
  };
}

export function respostas(...corpos: [status: number, corpo: unknown][]) {
  const buscar = vi.fn<typeof fetch>();
  for (const [status, corpo] of corpos) {
    buscar.mockResolvedValueOnce(new Response(JSON.stringify(corpo), { status }));
  }
  vi.stubGlobal('fetch', buscar);

  return buscar;
}
