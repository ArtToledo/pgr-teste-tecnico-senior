import { act, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { comConsultas, respostas } from '../test/consultas';
import { umDashboard, umaPaginaDeReunioes, umaReuniao, umResumo } from '../test/contrato';
import { TelaDashboard } from './TelaDashboard';
import { TelaResumo } from './TelaResumo';
import { TelaReunioes } from './TelaReunioes';

const PLANTA_ALFA = 'Unidade Industrial Alfa PL-01';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TelaReunioes', () => {
  it('mostra estado vazio quando a pagina nao traz itens', async () => {
    respostas([200, umaPaginaDeReunioes({ total: 0, itens: [], proximo_cursor: null })]);

    comConsultas(<TelaReunioes filtro={{ nivel: 'N5' }} paginacao={{}} />);

    expect(await screen.findByText('Nenhuma reunião com esses filtros')).toBeInTheDocument();
  });

  it('mostra a mensagem de erro da API', async () => {
    respostas([400, { erro: 'plantaId inválido', valor_recebido: 'x' }]);

    comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('plantaId inválido');
    expect(within(alerta).queryByRole('button', { name: 'Tentar novamente' })).toBeNull();
  });

  it('exibe campos aditivos com rotulo', async () => {
    respostas(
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

    comConsultas(<TelaReunioes filtro={{ plantaId: 1 }} paginacao={{}} />);

    expect(await screen.findByText('Estouro crítico')).toBeInTheDocument();
    expect(screen.getByText('Alerta alto')).toBeInTheDocument();
    expect(screen.getByText('2 top 3')).toBeInTheDocument();
    expect(screen.getByText('4 ms · 4 SQL')).toBeInTheDocument();
  });

  it('mostra os campos aditivos que a API calcula para cada reuniao', async () => {
    respostas([200, umaPaginaDeReunioes()]);

    comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);

    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toHaveAttribute(
      'href',
      '/reunioes/10',
    );
    expect(screen.getByText('Acima do previsto')).toBeInTheDocument();
    expect(screen.getByText('Alerta moderado')).toBeInTheDocument();
    expect(screen.getByText('1 top 3')).toBeInTheDocument();
  });
});

describe('falha ao atualizar em segundo plano', () => {
  it('mantem a lista ja exibida e avisa, em vez de trocar a tela pelo erro', async () => {
    respostas([200, umaPaginaDeReunioes()], [500, { erro: 'Erro interno do servidor' }]);
    const { cliente } = comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);
    expect(await screen.findByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();

    await act(() => cliente.refetchQueries());

    const aviso = await screen.findByRole('alert');
    expect(screen.getByRole('link', { name: 'Reunião #10' })).toBeInTheDocument();
    expect(aviso).toHaveTextContent('Não foi possível atualizar');
    expect(aviso).toHaveTextContent('Erro interno do servidor');
    expect(within(aviso).getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('mantem o resumo ja exibido e avisa', async () => {
    respostas([200, umResumo()], [500, { erro: 'Erro interno do servidor' }]);
    const { cliente } = comConsultas(<TelaResumo reuniaoId={10} />);
    expect(await screen.findByRole('heading', { name: 'Reunião #10' })).toBeInTheDocument();

    await act(() => cliente.refetchQueries());

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível atualizar');
    expect(screen.getByRole('heading', { name: 'Reunião #10' })).toBeInTheDocument();
  });

  it('mantem o dashboard ja exibido e avisa', async () => {
    respostas([200, umDashboard()], [500, { erro: 'Erro interno do servidor' }]);
    const { cliente } = comConsultas(<TelaDashboard plantaId={1} dias={10} />);
    expect(await screen.findByRole('heading', { level: 1, name: PLANTA_ALFA })).toBeInTheDocument();

    await act(() => cliente.refetchQueries());

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível atualizar');
    expect(screen.getByRole('heading', { level: 1, name: PLANTA_ALFA })).toBeInTheDocument();
  });
});

describe('ordem e padroes vem da API', () => {
  it('mostra os pilares na ordem em que a API devolve, sem reordenar', async () => {
    respostas([200, umResumo()]);

    comConsultas(<TelaResumo reuniaoId={10} />);

    const pilares = await screen.findByRole('list', { name: 'Pilares cronometrados' });
    expect(
      within(pilares)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('.faixa__nome')?.textContent),
    ).toEqual(['Qualidade', 'Segurança', 'Entrega']);
  });

  it('sem janela escolhida, nao manda dias e deixa a API aplicar o padrao', async () => {
    const buscar = respostas([200, umDashboard()]);

    comConsultas(<TelaDashboard plantaId={1} dias={undefined} />);

    expect(await screen.findByRole('heading', { level: 1, name: PLANTA_ALFA })).toBeInTheDocument();
    expect(buscar.mock.calls[0]?.[0]).toBe('/api/dashboard/1');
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

describe('livro de turno', () => {
  it('cada reuniao e uma linha com um elo so ate a ata, e cada celula diz o que mede', async () => {
    respostas([200, umaPaginaDeReunioes({ itens: [umaReuniao({ total_planos_vermelhos: 2 })] })]);

    comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);

    const elo = await screen.findByRole('link', { name: 'Reunião #10' });
    const linha = elo.closest('li') as HTMLElement;
    expect(within(linha).getAllByRole('link')).toHaveLength(1);
    for (const rotulo of [
      'Status',
      'Cronômetro',
      'Presença',
      'PIAPS',
      'Planos abertos',
      'Alerta',
    ]) {
      expect(within(linha).getByText(rotulo)).toBeInTheDocument();
    }
    expect(linha).toHaveTextContent('13:19');
    expect(linha).toHaveTextContent('Nível N1');
    expect(within(linha).getByText('2 vermelhos')).toBeInTheDocument();
  });

  it('com planta filtrada, o campo mostra o nome que veio na resposta', async () => {
    respostas([200, umaPaginaDeReunioes()]);

    comConsultas(<TelaReunioes filtro={{ plantaId: 1 }} paginacao={{}} />);

    expect(
      await screen.findByText('Unidade Industrial Alfa (PL-01)', { selector: '.campo__nota' }),
    ).toBeInTheDocument();
  });
});

describe('o normal fica em silencio no livro', () => {
  it('alerta normal, no prazo e concluida nao repetem texto na linha, mas o leitor de tela ouve', async () => {
    respostas([
      200,
      umaPaginaDeReunioes({
        itens: [
          umaReuniao({ status: 'CONCLUIDA', status_tempo: 'NO_PRAZO', nivel_alerta: 'NORMAL' }),
        ],
      }),
    ]);

    comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);

    const linha = (await screen.findByRole('link', { name: 'Reunião #10' })).closest(
      'li',
    ) as HTMLElement;
    for (const texto of ['Alerta: Alerta normal', 'Tempo: No prazo', 'Status: Concluída']) {
      expect(within(linha).getByText(texto)).toHaveClass('visually-hidden');
    }
    expect(linha.querySelector('.regua')).toBeNull();
  });

  it('o desvio aparece com glifo e texto', async () => {
    respostas([
      200,
      umaPaginaDeReunioes({
        itens: [
          umaReuniao({
            status: 'CANCELADA',
            status_tempo: 'ESTOURO_CRITICO',
            nivel_alerta: 'ALTO',
          }),
        ],
      }),
    ]);

    comConsultas(<TelaReunioes filtro={{}} paginacao={{}} />);

    const linha = (await screen.findByRole('link', { name: 'Reunião #10' })).closest(
      'li',
    ) as HTMLElement;
    for (const texto of ['Alerta alto', 'Estouro crítico', 'Cancelada']) {
      expect(within(linha).getByText(texto)).not.toHaveClass('visually-hidden');
    }
  });
});

describe('tabelas empilham no celular', () => {
  it('cada celula leva o rotulo da coluna para aparecer como rotulo: valor', async () => {
    respostas([
      200,
      umResumo({
        indicadores: [
          {
            id: 1,
            indicador_id: 1,
            nome: 'Delay',
            unidade: '%',
            periodo: '2026-03-03',
            real: 9,
            acumulado: 8,
            override_valor: null,
            valor_efetivo: 9,
            origem: 'TELEMETRIA',
            semaforo: 'VERMELHO',
            meta: 8,
            tipo_periodo: 'DIA',
          },
        ],
      }),
    ]);

    comConsultas(<TelaResumo reuniaoId={10} />);

    const tabela = await screen.findByRole('table');
    const cabecalhos = within(tabela)
      .getAllByRole('columnheader')
      .map((celula) => celula.textContent);
    const linha = within(tabela).getAllByRole('row')[1] as HTMLElement;
    const rotulos = [...linha.querySelectorAll('th, td')].map((celula) =>
      celula.getAttribute('data-rotulo'),
    );
    expect(rotulos).toEqual(cabecalhos);
    expect(tabela).toHaveClass('tabela--empilhavel');
  });
});

describe('andon do painel', () => {
  it('a faixa de saude mostra o estado que a API calculou, com texto e tom', async () => {
    respostas([200, umDashboard()]);

    comConsultas(<TelaDashboard plantaId={1} dias={undefined} />);

    const andon = await screen.findByRole('region', { name: 'Saúde operacional da janela' });
    expect(andon).toHaveTextContent('Crítico · escalonar ao N4');
    expect(andon).toHaveAttribute('data-tom', 'critico');
    expect(andon).toHaveTextContent('2 snapshots');
  });
});
