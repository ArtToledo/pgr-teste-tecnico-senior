import {
  type ConsultaDaListagemDeReunioes,
  ListarReunioesUseCase,
  type ReuniaoDaListagem,
} from '@/modules/reunioes/application';
import { Turno } from '@/modules/reunioes/domain';
import { reuniaoDaListagem, reunioesDaListagem } from '@test/builders/reunioes/reuniao-da-listagem';
import { MedidorFixo } from '@test/fakes';
import { ListagemDeReunioesEmMemoria } from '@test/fakes/reunioes/listagem-de-reunioes-em-memoria';

function montar(reunioes: readonly ReuniaoDaListagem[] = []) {
  const listagem = new ListagemDeReunioesEmMemoria(reunioes);
  const casoDeUso = new ListarReunioesUseCase(
    listagem,
    new MedidorFixo({ tempoMs: 11, consultasSql: 4 }),
  );

  return {
    listagem,
    listar: (consulta: ConsultaDaListagemDeReunioes = {}) => casoDeUso.execute(consulta),
  };
}

describe('ListarReunioesUseCase', () => {
  describe('montagem do item', () => {
    it('devolve os campos do legado na ordem dele e os aditivos depois', async () => {
      const { listar } = montar([
        reuniaoDaListagem({
          id: 42n,
          plantaId: 3,
          planta: { nome: 'Planta Beta', codigo: 'BET' },
          nivel: 'N2',
          dataReuniao: new Date('2026-03-11T00:00:00.000Z'),
          diaSemana: 'quarta-feira',
          inicio: new Date('2026-03-11T14:05:09.000Z'),
          fim: new Date('2026-03-11T14:30:00.000Z'),
          status: 'CONCLUIDA',
          campoTimerSegundos: 1000,
          resumoTexto: 'Ritual de area.',
          presencas: [
            { presente: true, papel: 'Facilitador', quantidade: 1 },
            { presente: true, papel: 'Participante', quantidade: 3 },
            { presente: false, papel: 'Coordenador', quantidade: 2 },
          ],
          piaps: [
            { top3: true, quantidade: 2 },
            { top3: false, quantidade: 1 },
          ],
          planos: [
            { concluido: false, status: 'EM_ANDAMENTO', semaforo: 'VERMELHO', quantidade: 1 },
            { concluido: false, status: 'EM_ANDAMENTO', semaforo: 'VERDE', quantidade: 1 },
            { concluido: true, status: 'EM_ANDAMENTO', semaforo: 'VERMELHO', quantidade: 4 },
          ],
        }),
      ]);

      const resposta = await listar();

      expect(resposta.itens[0]).toEqual({
        id: 42,
        planta_id: 3,
        planta_nome: 'Planta Beta (BET)',
        nivel: 'N2',
        data_reuniao: '2026-03-11',
        dia_semana: 'quarta-feira',
        inicio: '2026-03-11 14:05:09',
        fim: '2026-03-11 14:30:00',
        status: 'CONCLUIDA',
        campo_timer_segundos: 1000,
        resumo_texto: 'Ritual de area.',
        total_participantes: 6,
        total_presentes: 4,
        total_piaps: 3,
        total_planos_abertos: 2,
        status_tempo: 'ACIMA_DO_PREVISTO',
        total_lideres_presentes: 1,
        total_top3: 2,
        total_planos_vermelhos: 1,
        nivel_alerta: 'ALTO',
      });
      expect(Object.keys(resposta.itens[0])).toEqual([
        'id',
        'planta_id',
        'planta_nome',
        'nivel',
        'data_reuniao',
        'dia_semana',
        'inicio',
        'fim',
        'status',
        'campo_timer_segundos',
        'resumo_texto',
        'total_participantes',
        'total_presentes',
        'total_piaps',
        'total_planos_abertos',
        'status_tempo',
        'total_lideres_presentes',
        'total_top3',
        'total_planos_vermelhos',
        'nivel_alerta',
      ]);
    });

    it('reuniao sem presenca, piap nem plano zera as contagens e fica em alerta NORMAL', async () => {
      const { listar } = montar([reuniaoDaListagem()]);

      const [item] = (await listar()).itens;

      expect(item).toMatchObject({
        total_participantes: 0,
        total_presentes: 0,
        total_piaps: 0,
        total_planos_abertos: 0,
        total_lideres_presentes: 0,
        total_top3: 0,
        total_planos_vermelhos: 0,
        nivel_alerta: 'NORMAL',
      });
    });

    it('planta inexistente vira "Unidade #<id>", como no legado', async () => {
      const { listar } = montar([reuniaoDaListagem({ plantaId: 9, planta: null })]);

      const [item] = (await listar()).itens;

      expect(item.planta_nome).toBe('Unidade #9');
    });

    it('reuniao sem planta sai com planta_id 0 e "Unidade #0", como no legado', async () => {
      const { listar } = montar([reuniaoDaListagem({ plantaId: null, planta: null })]);

      const [item] = (await listar()).itens;

      expect(item).toMatchObject({ planta_id: 0, planta_nome: 'Unidade #0' });
    });

    it('nulos viram os padroes do legado: status ABERTA, cronometro 0 e textos vazios', async () => {
      const { listar } = montar([
        reuniaoDaListagem({
          diaSemana: null,
          inicio: null,
          fim: null,
          status: null,
          campoTimerSegundos: null,
          resumoTexto: null,
        }),
      ]);

      const [item] = (await listar()).itens;

      expect(item).toMatchObject({
        dia_semana: '',
        inicio: '',
        fim: '',
        status: 'ABERTA',
        campo_timer_segundos: 0,
        resumo_texto: '',
        status_tempo: 'NO_PRAZO',
      });
    });

    it('status de tempo usa o cronometro contra o tempo esperado do nivel', async () => {
      const { listar } = montar([
        reuniaoDaListagem({ id: 1n, nivel: 'N1', campoTimerSegundos: 901 }),
        reuniaoDaListagem({ id: 2n, nivel: 'N3', campoTimerSegundos: 300 }),
      ]);

      const itens = (await listar()).itens;

      expect(itens.map((item) => item.status_tempo)).toEqual(['ESTOURO_CRITICO', 'MUITO_CURTA']);
    });

    it('tres planos em aberto sem vermelho deixam a reuniao em alerta MODERADO', async () => {
      const { listar } = montar([
        reuniaoDaListagem({
          planos: [{ concluido: null, status: null, semaforo: 'AMARELO', quantidade: 3 }],
        }),
      ]);

      const [item] = (await listar()).itens;

      expect(item).toMatchObject({ total_planos_abertos: 3, nivel_alerta: 'MODERADO' });
    });
  });

  describe('envelope da resposta', () => {
    it('total e o tamanho da pagina e tempo_ms e consultas_sql vem do medidor', async () => {
      const { listar } = montar(reunioesDaListagem(3));

      const resposta = await listar();

      expect(resposta).toMatchObject({
        total: 3,
        tempo_ms: 11,
        consultas_sql: 4,
        proximo_cursor: null,
      });
      expect(Object.keys(resposta)).toEqual([
        'total',
        'tempo_ms',
        'consultas_sql',
        'itens',
        'proximo_cursor',
      ]);
    });
  });

  describe('filtros', () => {
    it('sem filtro pede ao banco o limite padrao de 12 mais um, sem cursor', async () => {
      const { listagem, listar } = montar();

      await listar();

      expect(listagem.ultimoFiltro).toEqual({
        plantaId: null,
        nivel: null,
        turno: null,
        aposId: null,
        quantidade: 13,
      });
    });

    it('le plantaId e nivel com espacos e caixa baixa, como o legado', async () => {
      const { listagem, listar } = montar();

      await listar({ plantaId: ' 7 ', nivel: ' n2 ' });

      expect(listagem.ultimoFiltro).toMatchObject({ plantaId: 7, nivel: 'N2' });
    });

    it.each([
      ['A', Turno.MANHA],
      ['manha', Turno.MANHA],
      ['b', Turno.TARDE],
      ['TARDE', Turno.TARDE],
      [' c ', Turno.NOITE],
      ['noite', Turno.NOITE],
    ])('turno %p vira a faixa de horas %p', async (turno, esperado) => {
      const { listagem, listar } = montar();

      await listar({ turno });

      expect(listagem.ultimoFiltro?.turno).toBe(esperado);
    });

    it('turno desconhecido e ignorado, como no legado', async () => {
      const { listagem, listar } = montar();

      await listar({ turno: 'D' });

      expect(listagem.ultimoFiltro?.turno).toBeNull();
    });

    it('parametros em branco sao tratados como ausentes', async () => {
      const { listagem, listar } = montar();

      await listar({ plantaId: '  ', nivel: '', turno: ' ' });

      expect(listagem.ultimoFiltro).toMatchObject({ plantaId: null, nivel: null, turno: null });
    });
  });

  describe('400 no formato do legado', () => {
    it.each(['abc', '-1', '1.5', '1,2'])(
      'plantaId %p e recusado com o valor recebido',
      async (plantaId) => {
        const { listar } = montar();

        await expect(listar({ plantaId })).rejects.toMatchObject({
          httpStatus: 400,
          message: 'plantaId inválido',
          detalhes: { valor_recebido: plantaId },
        });
      },
    );

    it.each(['N0', 'N6', 'X1', 'N 1'])(
      'nivel %p e recusado com os valores aceitos',
      async (nivel) => {
        const { listar } = montar();

        await expect(listar({ nivel })).rejects.toMatchObject({
          httpStatus: 400,
          message: 'nivel inválido',
          detalhes: { valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'] },
        });
      },
    );

    it('plantaId e validado antes do nivel, como no legado', async () => {
      const { listar } = montar();

      await expect(listar({ plantaId: 'x', nivel: 'N9' })).rejects.toMatchObject({
        message: 'plantaId inválido',
      });
    });

    it('limite fora de 1 a 100 e recusado', async () => {
      const { listar } = montar();

      await expect(listar({ limite: '101' })).rejects.toMatchObject({
        httpStatus: 400,
        message: 'limite inválido',
      });
    });

    it('cursor que nao e id e recusado', async () => {
      const { listar } = montar();

      await expect(listar({ cursor: 'abc' })).rejects.toMatchObject({
        httpStatus: 400,
        message: 'cursor inválido',
      });
    });
  });

  describe('paginacao', () => {
    it('com mais reunioes que o limite, devolve o limite e aponta o cursor para o ultimo id', async () => {
      const { listar } = montar(reunioesDaListagem(13));

      const resposta = await listar();

      expect(resposta.total).toBe(12);
      expect(resposta.itens.at(-1)?.id).toBe(12);
      expect(resposta.proximo_cursor).toBe(12);
    });

    it('com exatamente o limite, nao ha proxima pagina', async () => {
      const { listar } = montar(reunioesDaListagem(12));

      expect((await listar()).proximo_cursor).toBeNull();
    });

    it('o cursor continua do id seguinte ao ultimo visto ate o fim', async () => {
      const { listagem, listar } = montar(reunioesDaListagem(5));

      const primeira = await listar({ limite: '2' });
      const segunda = await listar({ limite: '2', cursor: String(primeira.proximo_cursor) });
      const terceira = await listar({ limite: '2', cursor: String(segunda.proximo_cursor) });

      expect(listagem.ultimoFiltro).toMatchObject({ aposId: 4, quantidade: 3 });
      expect(
        [primeira, segunda, terceira].map((pagina) => pagina.itens.map((item) => item.id)),
      ).toEqual([[1, 2], [3, 4], [5]]);
      expect(terceira.proximo_cursor).toBeNull();
    });
  });
});
