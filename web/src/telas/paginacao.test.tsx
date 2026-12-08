import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import type { PaginaReunioes } from '../api/contrato';
import { comConsultas, respostas } from '../test/consultas';
import { umaPagina, umaPaginaDeReunioes, umaReuniao, umPiap } from '../test/contrato';

function abrir(endereco: string) {
  window.history.replaceState(null, '', endereco);
  return comConsultas(<App />);
}

function pagina(ids: number[], proximo: number | null): PaginaReunioes {
  return umaPaginaDeReunioes({
    total: ids.length,
    itens: ids.map((id) => umaReuniao({ id })),
    proximo_cursor: proximo,
  });
}

const paginacao = () => screen.getByRole('navigation', { name: 'Páginas de reuniões' });
const botao = (nome: string) => within(paginacao()).getByRole('button', { name: nome });

beforeEach(() => {
  document.documentElement.dataset.tema = 'claro';
  vi.stubGlobal('scrollTo', vi.fn());
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  delete document.documentElement.dataset.tema;
  vi.unstubAllGlobals();
});

describe('paginacao por anterior e proxima', () => {
  it('pre-busca a proxima pagina pelo cursor da API e avanca sem nova consulta', async () => {
    const buscar = respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes?plantaId=1');

    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();
    await waitFor(() => expect(buscar).toHaveBeenCalledTimes(2));
    expect(buscar.mock.calls[1]?.[0]).toBe('/api/reunioes?plantaId=1&cursor=10');

    await userEvent.click(botao('Próxima'));

    expect(await screen.findByRole('link', { name: 'Reunião #11' })).toBeInTheDocument();
    expect(window.location.search).toBe('?plantaId=1&pagina=2&cursor=10');
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('na primeira pagina anterior fica desabilitada, e na ultima a proxima', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    expect(botao('Anterior')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Próxima')).toHaveAttribute('aria-disabled', 'false');
    expect(within(paginacao()).getByText('1')).toBeInTheDocument();

    await userEvent.click(botao('Próxima'));
    await screen.findByRole('link', { name: 'Reunião #11' });

    expect(botao('Próxima')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Anterior')).toHaveAttribute('aria-disabled', 'false');
    await userEvent.click(botao('Próxima'));
    expect(window.location.search).toBe('?pagina=2&cursor=10');
  });

  it('anterior volta pela pilha de cursores das paginas visitadas', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([20], 20)], [200, pagina([30], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));
    await screen.findByRole('link', { name: 'Reunião #20' });
    await userEvent.click(botao('Próxima'));
    await screen.findByRole('link', { name: 'Reunião #30' });
    expect(window.location.search).toBe('?pagina=3&cursor=20');

    await userEvent.click(botao('Anterior'));
    expect(await screen.findByRole('link', { name: 'Reunião #20' })).toBeInTheDocument();
    expect(window.location.search).toBe('?pagina=2&cursor=10');

    await userEvent.click(botao('Anterior'));
    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('a pagina e a faixa de itens aparecem no titulo da lista', async () => {
    respostas([200, pagina([10, 11], 11)], [200, pagina([12], null)]);
    abrir('/reunioes');

    expect(
      await screen.findByRole('heading', { name: 'Página 1 · reuniões 1–2' }),
    ).toBeInTheDocument();
    await userEvent.click(botao('Próxima'));

    expect(
      await screen.findByRole('heading', { name: 'Página 2 · reunião 3' }),
    ).toBeInTheDocument();
  });

  it('link colado sem historico reabre a pagina e anterior vira inicio', async () => {
    const buscar = respostas([200, pagina([49], null)], [200, pagina([1], 1)]);
    abrir('/reunioes?pagina=5&cursor=48');

    expect(await screen.findByRole('link', { name: 'Reunião #49' })).toBeInTheDocument();
    expect(buscar.mock.calls[0]?.[0]).toBe('/api/reunioes?cursor=48');
    expect(screen.getByRole('heading', { name: 'Página 5 · 1 reunião' })).toBeInTheDocument();
    expect(within(paginacao()).queryByRole('button', { name: 'Anterior' })).toBeNull();

    await userEvent.click(botao('Início'));

    expect(await screen.findByRole('link', { name: 'Reunião #1' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('recarregar no meio reabre a mesma pagina e mantem a pilha do historico', async () => {
    respostas([200, pagina([30], null)], [200, pagina([20], 20)]);
    window.history.replaceState(
      { anteriores: [10], tamanho: 1 },
      '',
      '/reunioes?pagina=3&cursor=20',
    );
    comConsultas(<App />);

    await screen.findByRole('link', { name: 'Reunião #30' });
    await userEvent.click(botao('Anterior'));

    expect(await screen.findByRole('link', { name: 'Reunião #20' })).toBeInTheDocument();
    expect(window.location.search).toBe('?pagina=2&cursor=10');
  });

  it('mudar filtro volta a primeira pagina e mantem o tamanho escolhido', async () => {
    const buscar = respostas([200, pagina([26], null)], [200, pagina([3], null)]);
    abrir('/reunioes?limite=25&pagina=2&cursor=25');

    await screen.findByRole('link', { name: 'Reunião #26' });
    await userEvent.selectOptions(screen.getByLabelText('Nível'), 'N2');

    expect(await screen.findByRole('link', { name: 'Reunião #3' })).toBeInTheDocument();
    expect(window.location.search).toBe('?nivel=N2&limite=25');
    expect(buscar.mock.calls[1]?.[0]).toBe('/api/reunioes?nivel=N2&limite=25');
  });

  it('mudar itens por pagina volta a primeira pagina e envia o limite; o padrao nao envia', async () => {
    const buscar = respostas(
      [200, pagina([13], null)],
      [200, pagina([1], null)],
      [200, pagina([2], null)],
    );
    abrir('/reunioes?pagina=2&cursor=12');

    await screen.findByRole('link', { name: 'Reunião #13' });
    await userEvent.selectOptions(within(paginacao()).getByLabelText('Itens por página'), '25');

    expect(await screen.findByRole('link', { name: 'Reunião #1' })).toBeInTheDocument();
    expect(window.location.search).toBe('?limite=25');
    expect(buscar.mock.calls[1]?.[0]).toBe('/api/reunioes?limite=25');

    await userEvent.selectOptions(within(paginacao()).getByLabelText('Itens por página'), '');
    expect(await screen.findByRole('link', { name: 'Reunião #2' })).toBeInTheDocument();
    expect(buscar.mock.calls[2]?.[0]).toBe('/api/reunioes');
  });

  it('mantem a pagina atual visivel enquanto a proxima carrega', async () => {
    let entregar: (resposta: Response) => void = () => undefined;
    const buscar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(pagina([10], 10))))
      .mockReturnValueOnce(
        new Promise<Response>((resolver) => {
          entregar = resolver;
        }),
      );
    vi.stubGlobal('fetch', buscar);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));

    expect(screen.getByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();
    expect(document.querySelector('.carregando')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Página 2 · carregando…' })).toBeInTheDocument();
    expect(botao('Próxima')).toHaveAttribute('aria-disabled', 'true');

    await act(async () => {
      entregar(new Response(JSON.stringify(pagina([11], null))));
      await Promise.resolve();
    });
    expect(await screen.findByRole('link', { name: 'Reunião #11' })).toBeInTheDocument();
  });

  it('voltar do navegador reabre a pagina anterior', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));
    await screen.findByRole('link', { name: 'Reunião #11' });

    act(() => window.history.back());

    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('fim da lista depois do ultimo item oferece voltar', async () => {
    respostas([200, pagina([], null)]);
    abrir('/reunioes?pagina=2&cursor=999');

    expect(await screen.findByText('Fim da lista')).toBeInTheDocument();
    expect(botao('Anterior')).toHaveAttribute('aria-disabled', 'false');
  });
});

describe('foco e anuncio ao trocar de pagina', () => {
  it('leva o foco ao titulo da lista com a pagina nova', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));

    const titulo = await screen.findByRole('heading', { name: 'Página 2 · reunião 2' });
    await waitFor(() => expect(document.activeElement).toBe(titulo));
  });

  it('carregar a tela nao tira o foco de onde ele esta', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes');

    const titulo = await screen.findByRole('heading', { name: /Página 1/ });
    expect(document.activeElement).not.toBe(titulo);
  });

  it('voltar do navegador anuncia a pagina sem mover o foco', async () => {
    respostas([200, pagina([10], 10)], [200, pagina([11], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));
    await screen.findByRole('link', { name: 'Reunião #11' });
    act(() => window.history.back());
    await screen.findByRole('link', { name: 'Reunião #10' });

    await waitFor(() =>
      expect(document.querySelector('.lista-paginada__anuncio')).toHaveTextContent(
        'Página 1 · reunião 1',
      ),
    );
  });

  it('lista longa tem os controles tambem no topo', async () => {
    respostas([200, pagina([1, 2, 3, 4, 5, 6], 6)], [200, pagina([7], null)]);
    abrir('/reunioes');

    await screen.findByRole('link', { name: 'Reunião #6' });

    expect(
      screen.getByRole('navigation', { name: 'Páginas de reuniões, topo da lista' }),
    ).toBeInTheDocument();
  });
});

describe('PIAPS e escalonamentos paginam igual', () => {
  it('PIAPS avanca pelo cursor e poe a pagina na URL', async () => {
    respostas(
      [200, umaPagina([umPiap({ id: 1 })], { proximo_cursor: 1 })],
      [200, umaPagina([umPiap({ id: 2 })])],
    );
    abrir('/piaps?status=ABERTO');

    await screen.findByRole('heading', { name: 'PIAP #1' });
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Páginas de PIAPS' })).getByRole('button', {
        name: 'Próxima',
      }),
    );

    expect(await screen.findByRole('heading', { name: 'PIAP #2' })).toBeInTheDocument();
    expect(window.location.search).toBe('?status=ABERTO&pagina=2&cursor=1');
  });
});
