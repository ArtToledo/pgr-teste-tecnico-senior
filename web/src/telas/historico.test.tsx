import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import type { PaginaReunioes } from '../api/contrato';
import { CampoPlanta } from '../components/Campos';
import { comConsultas, respostas } from '../test/consultas';
import { umDashboard, umaPaginaDeReunioes, umaReuniao, umResumo } from '../test/contrato';
import { TelaReunioes } from './TelaReunioes';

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

function respostasPorEndereco(responder: (endereco: string) => unknown) {
  const buscar = vi.fn<typeof fetch>((entrada) =>
    Promise.resolve(
      new Response(
        JSON.stringify(responder(entrada instanceof Request ? entrada.url : entrada.toString())),
      ),
    ),
  );
  vi.stubGlobal('fetch', buscar);

  return buscar;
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('voltar da ata ao livro', () => {
  it('volta para a lista de onde a ata foi aberta, com filtro, tamanho e pagina', async () => {
    respostasPorEndereco((endereco) => {
      if (endereco.includes('/resumo')) return umResumo();
      return endereco.includes('cursor=10') ? pagina([11], null) : pagina([10], 10);
    });
    abrir('/reunioes?nivel=N2&limite=10');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.click(botao('Próxima'));
    await userEvent.click(await screen.findByRole('link', { name: 'Reunião #11' }));
    await userEvent.click(await screen.findByRole('link', { name: /Livro de reuniões/ }));

    expect(window.location.pathname).toBe('/reunioes');
    expect(window.location.search).toBe('?nivel=N2&limite=10&pagina=2&cursor=10');
    expect(await screen.findByRole('link', { name: 'Reunião #11' })).toBeInTheDocument();
    expect(botao('Anterior')).toHaveAttribute('aria-disabled', 'false');
  });

  it('ata aberta por link colado volta ao livro sem filtro', async () => {
    respostas([200, umResumo()], [200, pagina([10], null)]);
    abrir('/reunioes/11');

    await userEvent.click(await screen.findByRole('link', { name: /Livro de reuniões/ }));

    expect(window.location.pathname).toBe('/reunioes');
    expect(window.location.search).toBe('');
  });
});

describe('campo planta espera a digitacao', () => {
  it('digitar 123 consulta uma vez, depois do atraso', () => {
    vi.useFakeTimers();
    const aoMudar = vi.fn();
    comConsultas(<CampoPlanta valor={undefined} aoMudar={aoMudar} />);
    const campo = screen.getByLabelText('Planta');

    fireEvent.change(campo, { target: { value: '1' } });
    fireEvent.change(campo, { target: { value: '12' } });
    fireEvent.change(campo, { target: { value: '123' } });
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(aoMudar).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(aoMudar.mock.calls[0]?.[0]).toBe(123);
  });

  it('enter e saida do campo confirmam na hora, sem esperar o atraso', () => {
    vi.useFakeTimers();
    const aoMudar = vi.fn();
    comConsultas(<CampoPlanta valor={undefined} aoMudar={aoMudar} />);
    const campo = screen.getByLabelText('Planta');

    fireEvent.change(campo, { target: { value: '7' } });
    fireEvent.keyDown(campo, { key: 'Enter' });
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(aoMudar.mock.calls[0]?.[0]).toBe(7);

    fireEvent.change(campo, { target: { value: '8' } });
    fireEvent.blur(campo);
    expect(aoMudar).toHaveBeenCalledTimes(2);
    expect(aoMudar.mock.calls[1]?.[0]).toBe(8);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(aoMudar).toHaveBeenCalledTimes(2);
  });

  it('setas e botoes continuam imediatos', () => {
    vi.useFakeTimers();
    const aoMudar = vi.fn();
    comConsultas(<CampoPlanta valor={5} aoMudar={aoMudar} />);

    fireEvent.keyDown(screen.getByLabelText('Planta'), { key: 'ArrowUp' });
    expect(aoMudar.mock.calls[0]?.[0]).toBe(6);

    fireEvent.click(screen.getByRole('button', { name: 'Planta anterior' }));
    expect(aoMudar.mock.calls[1]?.[0]).toBe(4);
  });
});

describe('filtro empilha entrada no historico', () => {
  it('trocar o nivel e voltar do navegador desfaz o filtro', async () => {
    respostasPorEndereco(() => pagina([10], null));
    abrir('/reunioes?plantaId=2');

    await screen.findByRole('link', { name: 'Reunião #10' });
    await userEvent.selectOptions(screen.getByLabelText('Nível'), 'N2');
    expect(window.location.search).toBe('?plantaId=2&nivel=N2');

    act(() => window.history.back());

    await waitFor(() => expect(window.location.search).toBe('?plantaId=2'));
    await waitFor(() => expect(screen.getByLabelText('Nível')).toHaveValue(''));
  });

  it('a digitacao na planta substitui a entrada, sem empilhar cada numero', async () => {
    respostasPorEndereco(() => pagina([10], null));
    abrir('/reunioes?nivel=N2');
    const antes = window.history.length;

    await screen.findByRole('link', { name: 'Reunião #10' });
    const campo = screen.getByLabelText('Planta');
    fireEvent.change(campo, { target: { value: '3' } });
    fireEvent.keyDown(campo, { key: 'Enter' });

    expect(window.location.search).toBe('?plantaId=3&nivel=N2');
    expect(window.history.length).toBe(antes);
  });
});

describe('faixa de itens so com historico coerente', () => {
  it('link colado na pagina 2 mostra so a quantidade, sem inventar a faixa', async () => {
    const ids = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
    respostasPorEndereco(() => pagina(ids, 22));
    abrir('/reunioes?limite=10&pagina=2&cursor=12');

    expect(
      await screen.findByRole('heading', { name: 'Página 2 · 10 reuniões' }),
    ).toBeInTheDocument();
  });
});

describe('endereco canonico', () => {
  it('parametros invalidos saem da URL ao carregar', async () => {
    respostasPorEndereco(() => pagina([10], null));
    abrir('/reunioes?plantaId=abc&limite=1000&nivel=zz&pagina=abc');

    await waitFor(() => expect(window.location.search).toBe(''));
    expect(window.location.pathname).toBe('/reunioes');
  });

  it('janela do painel fora das opcoes sai da URL', async () => {
    respostasPorEndereco(() => umDashboard());
    abrir('/dashboard/1?dias=7');

    await waitFor(() => expect(window.location.search).toBe(''));
    expect(window.location.pathname).toBe('/dashboard/1');
  });
});

describe('planta sem registros', () => {
  it('a nota do campo diz que a lista nao tem registro da planta', async () => {
    respostas([200, pagina([], null)]);

    comConsultas(<TelaReunioes filtro={{ plantaId: 99999 }} paginacao={{}} />);

    expect(
      await screen.findByText('Planta #99999 · nenhum registro nesta lista', {
        selector: '.campo__nota',
      }),
    ).toBeInTheDocument();
  });
});
