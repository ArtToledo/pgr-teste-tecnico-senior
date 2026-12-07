import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { umaPaginaDeReunioes, umaReuniao } from '../test/contrato';
import { TelaResumo } from './TelaResumo';
import { TelaReunioes } from './TelaReunioes';

function comConsultas(conteudo: ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(<QueryClientProvider client={cliente}>{conteudo}</QueryClientProvider>);
}

function respostas(...corpos: [status: number, corpo: unknown][]) {
  const buscar = vi.fn<typeof fetch>();
  for (const [status, corpo] of corpos) {
    buscar.mockResolvedValueOnce(new Response(JSON.stringify(corpo), { status }));
  }
  vi.stubGlobal('fetch', buscar);

  return buscar;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TelaReunioes', () => {
  it('mostra estado vazio quando a pagina nao traz itens', async () => {
    respostas([200, umaPaginaDeReunioes({ total: 0, itens: [], proximo_cursor: null })]);

    comConsultas(<TelaReunioes filtro={{ nivel: 'N5' }} />);

    expect(await screen.findByText('Nenhuma reunião com esses filtros')).toBeInTheDocument();
  });

  it('mostra a mensagem de erro da API', async () => {
    respostas([400, { erro: 'plantaId inválido', valor_recebido: 'x' }]);

    comConsultas(<TelaReunioes filtro={{}} />);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('plantaId inválido');
    expect(within(alerta).queryByRole('button', { name: 'Tentar novamente' })).toBeNull();
  });

  it('exibe campos aditivos com rotulo e carrega a proxima pagina pelo cursor', async () => {
    const buscar = respostas(
      [
        200,
        umaPaginaDeReunioes({
          itens: [
            umaReuniao({ status_tempo: 'ESTOURO_CRITICO', nivel_alerta: 'ALTO', total_top3: 2 }),
          ],
          proximo_cursor: 10,
        }),
      ],
      [200, umaPaginaDeReunioes({ itens: [umaReuniao({ id: 11 })], proximo_cursor: null })],
    );

    comConsultas(<TelaReunioes filtro={{ plantaId: 1 }} />);

    expect(await screen.findByText('Estouro crítico')).toBeInTheDocument();
    expect(screen.getByText('Alerta alto')).toBeInTheDocument();
    expect(screen.getByText('2 top 3')).toBeInTheDocument();
    expect(screen.getByText('4 ms · 4 consultas SQL')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }));

    expect(await screen.findByRole('link', { name: 'Reunião #11' })).toBeInTheDocument();
    expect(buscar.mock.calls[1]?.[0]).toBe('/api/reunioes?plantaId=1&cursor=10');
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('mostra os campos aditivos que a API calcula para cada reuniao', async () => {
    respostas([200, umaPaginaDeReunioes()]);

    comConsultas(<TelaReunioes filtro={{}} />);

    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toHaveAttribute(
      'href',
      '/reunioes/10',
    );
    expect(screen.getByText('Acima do previsto')).toBeInTheDocument();
    expect(screen.getByText('Alerta moderado')).toBeInTheDocument();
    expect(screen.getByText('1 top 3')).toBeInTheDocument();
  });
});

describe('TelaResumo', () => {
  it('trata o 404 com a mensagem da API e sem oferecer repeticao', async () => {
    respostas([404, { erro: 'Reunião não encontrada' }]);

    comConsultas(<TelaResumo reuniaoId={999999} />);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Reunião não encontrada');
    expect(alerta).toHaveTextContent('HTTP 404');
    expect(within(alerta).queryByRole('button')).toBeNull();
  });
});
