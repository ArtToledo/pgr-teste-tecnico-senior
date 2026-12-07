import {
  LIMITE_PADRAO_DE_ESCALONAMENTOS,
  ListarEscalonamentosUseCase,
} from '@/modules/ocorrencias/application';
import { ErroDeParametroInvalido } from '@/shared/application';
import { umElo, umEscalonamentoDaTrilha } from '@test/builders/ocorrencias';
import { MedidorFixo } from '@test/fakes';
import { ConsultaDeEscalonamentosEmMemoria } from '@test/fakes/ocorrencias';

function listarEscalonamentos(consulta = new ConsultaDeEscalonamentosEmMemoria()) {
  return new ListarEscalonamentosUseCase(
    consulta,
    new MedidorFixo({ tempoMs: 2, consultasSql: 3 }),
  );
}

describe('ListarEscalonamentosUseCase', () => {
  it('monta o escalonamento com anterior, resumo do PIAP e os campos aditivos, na ordem do legado', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria(
      [
        umEscalonamentoDaTrilha({
          id: 12n,
          piapId: 30n,
          nivelOrigem: 'N2',
          nivelDestino: 'N4',
          campoEscalonadoId: 11n,
        }),
      ],
      [umElo({ id: 11n, nivelOrigem: 'N1', nivelDestino: 'N2' })],
    );

    const resposta = await listarEscalonamentos(consulta).execute({});

    expect(resposta).toEqual({
      total: 1,
      tempo_ms: 2,
      consultas_sql: 3,
      itens: [
        {
          id: 12,
          piap_id: 30,
          nivel_origem: 'N2',
          nivel_destino: 'N4',
          campo_escalonado_id: 11,
          escalonamento_anterior: { id: 11, nivel_origem: 'N1', nivel_destino: 'N2' },
          motivo: 'Precisa de decisao do nivel superior',
          criado_em: '2026-03-10 09:00:00',
          piap_resumo: { problema: 'Parada na envasadora', status: 'ABERTO', planta_id: 2 },
          tipo_movimento: 'ESCALONAMENTO_ACELERADO',
          profundidade_cadeia: 2,
        },
      ],
      proximo_cursor: null,
    });
    expect(Object.keys(resposta.itens[0])).toEqual([
      'id',
      'piap_id',
      'nivel_origem',
      'nivel_destino',
      'campo_escalonado_id',
      'escalonamento_anterior',
      'motivo',
      'criado_em',
      'piap_resumo',
      'tipo_movimento',
      'profundidade_cadeia',
    ]);
  });

  it('sem anterior, o anterior e nulo e a profundidade e 1', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria([umEscalonamentoDaTrilha()]);

    const [item] = (await listarEscalonamentos(consulta).execute({})).itens;

    expect(item.escalonamento_anterior).toBeNull();
    expect(item.profundidade_cadeia).toBe(1);
    expect(item.tipo_movimento).toBe('ESCALONAMENTO_DIRETO');
  });

  it('anterior apontado mas inexistente no banco sai nulo, com o id apontado preservado', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria([
      umEscalonamentoDaTrilha({ campoEscalonadoId: 999n }),
    ]);

    const [item] = (await listarEscalonamentos(consulta).execute({})).itens;

    expect(item.campo_escalonado_id).toBe(999);
    expect(item.escalonamento_anterior).toBeNull();
    expect(item.profundidade_cadeia).toBe(1);
  });

  it('percorre a cadeia de anteriores e para na profundidade maxima', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria(
      [
        umEscalonamentoDaTrilha({ id: 20n, campoEscalonadoId: 3n }),
        umEscalonamentoDaTrilha({ id: 21n, campoEscalonadoId: 6n }),
      ],
      [
        umElo({ id: 1n }),
        umElo({ id: 2n, campoEscalonadoId: 1n }),
        umElo({ id: 3n, campoEscalonadoId: 2n }),
        umElo({ id: 4n, campoEscalonadoId: 3n }),
        umElo({ id: 5n, campoEscalonadoId: 4n }),
        umElo({ id: 6n, campoEscalonadoId: 5n }),
      ],
    );

    const itens = (await listarEscalonamentos(consulta).execute({})).itens;

    expect(itens.map((item) => item.profundidade_cadeia)).toEqual([4, 5]);
  });

  it('trata nulos como o legado: niveis e motivo vazios, piap_id e planta_id zero, resumo nulo', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria(
      [
        umEscalonamentoDaTrilha({
          id: 1n,
          piapId: null,
          nivelOrigem: null,
          nivelDestino: null,
          motivo: null,
          criadoEm: null,
          piap: null,
          campoEscalonadoId: 5n,
        }),
        umEscalonamentoDaTrilha({
          id: 2n,
          piap: { problema: null, status: null, plantaId: null },
        }),
      ],
      [umElo({ id: 5n, nivelOrigem: null, nivelDestino: null })],
    );

    const [semDados, resumoVazio] = (await listarEscalonamentos(consulta).execute({})).itens;

    expect(semDados).toMatchObject({
      piap_id: 0,
      nivel_origem: '',
      nivel_destino: '',
      escalonamento_anterior: { id: 5, nivel_origem: null, nivel_destino: null },
      motivo: '',
      criado_em: '',
      piap_resumo: null,
      tipo_movimento: 'INDEFINIDO',
    });
    expect(resumoVazio.piap_resumo).toEqual({ problema: null, status: null, planta_id: 0 });
  });

  describe.each([
    ['nivelOrigem', 'nivelOrigem inválido'],
    ['nivelDestino', 'nivelDestino inválido'],
  ] as const)('filtro %s', (parametro, mensagem) => {
    it.each([
      [' n3 ', 'N3'],
      ['N1', 'N1'],
      ['n5', 'N5'],
    ])('%p normaliza para %p', async (valor, esperado) => {
      const consulta = new ConsultaDeEscalonamentosEmMemoria();

      await listarEscalonamentos(consulta).execute({ [parametro]: valor });

      expect(consulta.ultimoFiltro?.[parametro]).toBe(esperado);
    });

    it('em branco e ignorado', async () => {
      const consulta = new ConsultaDeEscalonamentosEmMemoria();

      await listarEscalonamentos(consulta).execute({ [parametro]: ' ' });

      expect(consulta.ultimoFiltro?.[parametro]).toBeUndefined();
    });

    it.each(['N0', 'N6', 'N', '3', "N1' OR '1'='1", 'N1,N2'])(
      '%p responde 400 com a mensagem do legado, sem consultar',
      async (valor) => {
        const consulta = new ConsultaDeEscalonamentosEmMemoria();

        const execucao = listarEscalonamentos(consulta).execute({ [parametro]: valor });

        await expect(execucao).rejects.toThrow(ErroDeParametroInvalido);
        await expect(execucao).rejects.toMatchObject({
          httpStatus: 400,
          message: mensagem,
          detalhes: {},
        });
        expect(consulta.filtrosRecebidos).toHaveLength(0);
      },
    );
  });

  it('combina origem e destino no mesmo filtro', async () => {
    const consulta = new ConsultaDeEscalonamentosEmMemoria([
      umEscalonamentoDaTrilha({ id: 1n, nivelOrigem: 'N1', nivelDestino: 'N2' }),
      umEscalonamentoDaTrilha({ id: 2n, nivelOrigem: 'N1', nivelDestino: 'N3' }),
      umEscalonamentoDaTrilha({ id: 3n, nivelOrigem: 'N2', nivelDestino: 'N3' }),
    ]);

    const resposta = await listarEscalonamentos(consulta).execute({
      nivelOrigem: 'n1',
      nivelDestino: 'n3',
    });

    expect(resposta.itens.map((item) => item.id)).toEqual([2]);
  });

  describe('paginacao', () => {
    const vinteEscalonamentos = Array.from({ length: 20 }, (_, indice) =>
      umEscalonamentoDaTrilha({ id: BigInt(indice + 1) }),
    );

    it('sem limite, usa o limite do legado e pede uma linha a mais', async () => {
      const consulta = new ConsultaDeEscalonamentosEmMemoria(vinteEscalonamentos);

      const resposta = await listarEscalonamentos(consulta).execute({});

      expect(LIMITE_PADRAO_DE_ESCALONAMENTOS).toBe(15);
      expect(consulta.ultimoFiltro).toEqual({ cursor: null, quantidade: 16 });
      expect(resposta.total).toBe(15);
      expect(resposta.proximo_cursor).toBe(15);
    });

    it('com cursor, entrega o resto e fecha com cursor nulo', async () => {
      const consulta = new ConsultaDeEscalonamentosEmMemoria(vinteEscalonamentos);

      const resposta = await listarEscalonamentos(consulta).execute({ cursor: '15', limite: '10' });

      expect(resposta.itens.map((item) => item.id)).toEqual([16, 17, 18, 19, 20]);
      expect(resposta.proximo_cursor).toBeNull();
    });

    it('cursor invalido e 400, sem consultar', async () => {
      const consulta = new ConsultaDeEscalonamentosEmMemoria();

      await expect(listarEscalonamentos(consulta).execute({ cursor: 'abc' })).rejects.toMatchObject(
        { httpStatus: 400, message: 'cursor inválido' },
      );
      expect(consulta.filtrosRecebidos).toHaveLength(0);
    });
  });
});
