import { LIMITE_PADRAO_DE_PIAPS, ListarPiapsUseCase } from '@/modules/ocorrencias/application';
import { ErroDeParametroInvalido } from '@/shared/application';
import { instante } from '@test/builders';
import { umComentarioDoPiap, umEscalonamentoDoPiap, umPiap } from '@test/builders/ocorrencias';
import { MedidorFixo } from '@test/fakes';
import { ConsultaDePiapsEmMemoria } from '@test/fakes/ocorrencias';

function listarPiaps(consulta = new ConsultaDePiapsEmMemoria()) {
  return new ListarPiapsUseCase(consulta, new MedidorFixo({ tempoMs: 4, consultasSql: 3 }));
}

describe('ListarPiapsUseCase', () => {
  it('monta o PIAP com autor, escalonamentos, comentarios e prioridade, na ordem de campos do legado', async () => {
    const consulta = new ConsultaDePiapsEmMemoria([
      umPiap({
        id: 42n,
        plantaId: 3,
        reuniaoId: 900n,
        autor: { id: 7, nome: 'Ana Souza', cargo: 'Supervisora' },
        top3: true,
        goAndSee: true,
        escalonamentos: [
          umEscalonamentoDoPiap({ id: 70n, nivelOrigem: 'N1', nivelDestino: 'N2' }),
          umEscalonamentoDoPiap({
            id: 71n,
            nivelOrigem: 'N2',
            nivelDestino: 'N3',
            campoEscalonadoId: 70n,
            criadoEm: instante('2026-03-10 10:05:09'),
          }),
        ],
        comentarios: [
          umComentarioDoPiap({ id: 501n, nomeDoAutor: 'Bruno Lima', texto: 'Visto em campo' }),
        ],
      }),
    ]);

    const resposta = await listarPiaps(consulta).execute({});

    expect(resposta).toEqual({
      total: 1,
      tempo_ms: 4,
      consultas_sql: 3,
      itens: [
        {
          id: 42,
          planta_id: 3,
          reuniao_id: 900,
          criado_por: { id: 7, nome: 'Ana Souza', cargo: 'Supervisora' },
          problema: 'Parada na envasadora',
          impacto: 'Perda de ritmo',
          acao_imediata: 'Ajuste da esteira',
          top3: true,
          go_and_see: true,
          suporte_solicitado: false,
          status: 'ABERTO',
          criado_em: '2026-03-10 08:15:00',
          escalonamentos: [
            {
              id: 70,
              nivel_origem: 'N1',
              nivel_destino: 'N2',
              campo_escalonado_id: null,
              motivo: 'Precisa de decisao do nivel superior',
              criado_em: '2026-03-10 09:00:00',
            },
            {
              id: 71,
              nivel_origem: 'N2',
              nivel_destino: 'N3',
              campo_escalonado_id: 70,
              motivo: 'Precisa de decisao do nivel superior',
              criado_em: '2026-03-10 10:05:09',
            },
          ],
          comentarios: [
            {
              id: 501,
              autor: 'Bruno Lima',
              texto: 'Visto em campo',
              criado_em: '2026-03-10 12:30:00',
            },
          ],
          prioridade: 'P0_IMEDIATA',
        },
      ],
      proximo_cursor: null,
    });
    expect(Object.keys(resposta)).toEqual([
      'total',
      'tempo_ms',
      'consultas_sql',
      'itens',
      'proximo_cursor',
    ]);
    expect(Object.keys(resposta.itens[0])).toEqual([
      'id',
      'planta_id',
      'reuniao_id',
      'criado_por',
      'problema',
      'impacto',
      'acao_imediata',
      'top3',
      'go_and_see',
      'suporte_solicitado',
      'status',
      'criado_em',
      'escalonamentos',
      'comentarios',
      'prioridade',
    ]);
  });

  it('trata nulos como o legado: texto vazio, falso, zero, autor nulo e niveis presumidos N1 e N2', async () => {
    const consulta = new ConsultaDePiapsEmMemoria([
      umPiap({
        plantaId: null,
        reuniaoId: null,
        autor: null,
        problema: null,
        impacto: null,
        acaoImediata: null,
        top3: null,
        goAndSee: null,
        suporteSolicitado: null,
        status: null,
        criadoEm: null,
        escalonamentos: [
          umEscalonamentoDoPiap({
            nivelOrigem: null,
            nivelDestino: null,
            motivo: null,
            criadoEm: null,
          }),
        ],
        comentarios: [umComentarioDoPiap({ nomeDoAutor: null, texto: null, criadoEm: null })],
      }),
    ]);

    const [piap] = (await listarPiaps(consulta).execute({})).itens;

    expect(piap).toMatchObject({
      planta_id: 0,
      reuniao_id: 0,
      criado_por: null,
      problema: '',
      impacto: '',
      acao_imediata: '',
      top3: false,
      go_and_see: false,
      suporte_solicitado: false,
      status: '',
      criado_em: '',
      escalonamentos: [{ nivel_origem: 'N1', nivel_destino: 'N2', motivo: '', criado_em: '' }],
      comentarios: [{ autor: 'N/A', texto: null, criado_em: '' }],
    });
  });

  it('autor do PIAP sem cargo sai com cargo nulo', async () => {
    const consulta = new ConsultaDePiapsEmMemoria([
      umPiap({ autor: { id: 9, nome: 'Carla', cargo: null } }),
    ]);

    const [piap] = (await listarPiaps(consulta).execute({})).itens;

    expect(piap.criado_por).toEqual({ id: 9, nome: 'Carla', cargo: null });
  });

  it('prioridade considera o maior nivel atingido e o status encerrado', async () => {
    const consulta = new ConsultaDePiapsEmMemoria([
      umPiap({
        id: 1n,
        suporteSolicitado: true,
        escalonamentos: [umEscalonamentoDoPiap({ nivelDestino: 'N4' })],
      }),
      umPiap({ id: 2n, top3: true, goAndSee: true, suporteSolicitado: true, status: 'fechado' }),
    ]);

    const itens = (await listarPiaps(consulta).execute({})).itens;

    expect(itens.map((piap) => piap.prioridade)).toEqual(['P1_ALTA', 'P3_ROTINA']);
  });

  describe('filtro de status', () => {
    it('normaliza em maiusculas, sem espacos, antes de consultar', async () => {
      const consulta = new ConsultaDePiapsEmMemoria([
        umPiap({ id: 1n, status: 'Aberto' }),
        umPiap({ id: 2n, status: 'FECHADO' }),
      ]);

      const resposta = await listarPiaps(consulta).execute({ status: '  aberto ' });

      expect(consulta.ultimoFiltro?.status).toBe('ABERTO');
      expect(resposta.itens.map((piap) => piap.id)).toEqual([1]);
    });

    it('aceita sublinhado e digitos', async () => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await listarPiaps(consulta).execute({ status: 'em_analise_2' });

      expect(consulta.ultimoFiltro?.status).toBe('EM_ANALISE_2');
    });

    it('em branco e ignorado', async () => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await listarPiaps(consulta).execute({ status: '   ' });

      expect(consulta.ultimoFiltro?.status).toBeUndefined();
    });

    it.each(['em-andamento', "ABERTO' OR 1=1", 'em andamento', 'ABERTO,FECHADO'])(
      'recusa %p com 400 e a mensagem do legado, sem consultar',
      async (status) => {
        const consulta = new ConsultaDePiapsEmMemoria();

        const execucao = listarPiaps(consulta).execute({ status });

        await expect(execucao).rejects.toThrow(ErroDeParametroInvalido);
        await expect(execucao).rejects.toMatchObject({
          httpStatus: 400,
          message: 'Filtro de status inválido',
          detalhes: {},
        });
        expect(consulta.filtrosRecebidos).toHaveLength(0);
      },
    );

    it('valor repetido na query vira lista unida por virgula e e recusado', async () => {
      await expect(listarPiaps().execute({ status: ['ABERTO', 'FECHADO'] })).rejects.toMatchObject({
        message: 'Filtro de status inválido',
      });
    });
  });

  describe('filtro de top3', () => {
    it.each(['true', '1', 'sim', ' TRUE ', 'Sim'])('%p filtra so os top3', async (top3) => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await listarPiaps(consulta).execute({ top3 });

      expect(consulta.ultimoFiltro?.top3).toBe(true);
    });

    it.each(['false', '0', 'nao', ' NAO '])('%p filtra so os que nao sao top3', async (top3) => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await listarPiaps(consulta).execute({ top3 });

      expect(consulta.ultimoFiltro?.top3).toBe(false);
    });

    it.each(['talvez', 'não', '2', ''])('%p e ignorado, sem erro', async (top3) => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await listarPiaps(consulta).execute({ top3 });

      expect(consulta.ultimoFiltro?.top3).toBeUndefined();
    });
  });

  describe('paginacao', () => {
    const quinzePiaps = Array.from({ length: 15 }, (_, indice) =>
      umPiap({ id: BigInt(indice + 1) }),
    );

    it('sem limite, usa o limite do legado e pede uma linha a mais', async () => {
      const consulta = new ConsultaDePiapsEmMemoria(quinzePiaps);

      const resposta = await listarPiaps(consulta).execute({});

      expect(LIMITE_PADRAO_DE_PIAPS).toBe(12);
      expect(consulta.ultimoFiltro).toEqual({ cursor: null, quantidade: 13 });
      expect(resposta.total).toBe(12);
      expect(resposta.proximo_cursor).toBe(12);
    });

    it('com cursor, continua depois do ultimo id visto ate o fim', async () => {
      const consulta = new ConsultaDePiapsEmMemoria(quinzePiaps);

      const resposta = await listarPiaps(consulta).execute({ limite: '5', cursor: '12' });

      expect(consulta.ultimoFiltro).toEqual({ cursor: 12, quantidade: 6 });
      expect(resposta.itens.map((piap) => piap.id)).toEqual([13, 14, 15]);
      expect(resposta.total).toBe(3);
      expect(resposta.proximo_cursor).toBeNull();
    });

    it('limite fora da faixa e 400, sem consultar', async () => {
      const consulta = new ConsultaDePiapsEmMemoria();

      await expect(listarPiaps(consulta).execute({ limite: '101' })).rejects.toMatchObject({
        httpStatus: 400,
        message: 'limite inválido',
      });
      expect(consulta.filtrosRecebidos).toHaveLength(0);
    });
  });
});
