import { type Escalonamento, type Piap, type Prisma } from '@/generated/prisma/client';
import { ListarEscalonamentosUseCase } from '@/modules/ocorrencias/application';
import { ConsultaDeEscalonamentosPrisma } from '@/modules/ocorrencias/infrastructure';
import { MassaDeTeste } from '@test/builders';
import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';

const TETO_DE_COMANDOS_SQL = 4;
const TODOS = { cursor: null, quantidade: 100 } as const;

describe('ConsultaDeEscalonamentosPrisma', () => {
  let banco: BancoDeTeste;
  let massa: MassaDeTeste;
  let consulta: ConsultaDeEscalonamentosPrisma;
  let piap: Piap;

  beforeAll(() => {
    banco = abrirBancoDeTeste();
    consulta = new ConsultaDeEscalonamentosPrisma(banco.prisma);
  });

  beforeEach(async () => {
    await limparBanco(banco.prisma);
    massa = new MassaDeTeste(banco.prisma);
    const planta = await massa.planta();
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    piap = await massa.piap({
      plantaId: planta.id,
      reuniaoId: reuniao.id,
      problema: 'Parada na envasadora',
      status: 'ABERTO',
    });
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  const novoEscalonamento = (dados: Partial<Prisma.EscalonamentoUncheckedCreateInput> = {}) =>
    massa.escalonamento({ piapId: piap.id, ...dados });

  async function cadeiaDe(tamanho: number): Promise<Escalonamento[]> {
    const cadeia: Escalonamento[] = [];
    for (let i = 0; i < tamanho; i += 1) {
      cadeia.push(await novoEscalonamento({ campoEscalonadoId: cadeia.at(-1)?.id ?? null }));
    }
    return cadeia;
  }

  const listarComCasoDeUso = (parametros: Record<string, string> = {}) =>
    contarComandosSql(banco.contexto, () =>
      new ListarEscalonamentosUseCase(consulta, banco.contexto).execute(parametros),
    );

  it('traz o escalonamento com o resumo do PIAP, em ordem de id', async () => {
    const primeiro = await novoEscalonamento({ nivelOrigem: 'N1', nivelDestino: 'N2' });
    const segundo = await novoEscalonamento({ nivelOrigem: 'N2', nivelDestino: 'N3' });
    await banco.prisma.escalonamento.update({
      where: { id: primeiro.id },
      data: { motivo: primeiro.motivo },
    });

    const { escalonamentos } = await consulta.listar(TODOS);

    expect(escalonamentos).toEqual([
      {
        id: primeiro.id,
        piapId: piap.id,
        nivelOrigem: 'N1',
        nivelDestino: 'N2',
        campoEscalonadoId: null,
        motivo: primeiro.motivo,
        criadoEm: primeiro.criadoEm,
        piap: { problema: 'Parada na envasadora', status: 'ABERTO', plantaId: piap.plantaId },
      },
      expect.objectContaining({ id: segundo.id, nivelOrigem: 'N2', nivelDestino: 'N3' }),
    ]);
  });

  it('escalonamento sem PIAP vem sem resumo', async () => {
    await banco.prisma.escalonamento.create({
      data: { piapId: null, nivelOrigem: 'N1', nivelDestino: 'N2' },
    });

    const { escalonamentos } = await consulta.listar(TODOS);

    expect(escalonamentos[0].piap).toBeNull();
  });

  it('traz os anteriores da cadeia com os niveis', async () => {
    const anterior = await novoEscalonamento({ nivelOrigem: 'N1', nivelDestino: 'N2' });
    await novoEscalonamento({
      nivelOrigem: 'N2',
      nivelDestino: 'N3',
      campoEscalonadoId: anterior.id,
    });

    const { anteriores } = await consulta.listar({ cursor: Number(anterior.id), quantidade: 10 });

    expect(anteriores).toEqual([
      { id: anterior.id, nivelOrigem: 'N1', nivelDestino: 'N2', campoEscalonadoId: null },
    ]);
  });

  it('busca no maximo 4 saltos para tras, o suficiente para a profundidade maxima', async () => {
    const cadeia = await cadeiaDe(7);
    const ultimo = cadeia[6];

    const { escalonamentos, anteriores } = await consulta.listar({
      cursor: Number(cadeia[5].id),
      quantidade: 10,
    });

    expect(escalonamentos.map((item) => item.id)).toEqual([ultimo.id]);
    expect(anteriores.map((elo) => elo.id)).toEqual(
      cadeia.slice(2, 6).map((escalonamento) => escalonamento.id),
    );
  });

  it('cadeia circular termina', async () => {
    const primeiro = await novoEscalonamento();
    const segundo = await novoEscalonamento({ campoEscalonadoId: primeiro.id });
    await banco.prisma.escalonamento.update({
      where: { id: primeiro.id },
      data: { campoEscalonadoId: segundo.id },
    });

    const { resultado } = await listarComCasoDeUso();

    expect(resultado.itens.map((item) => item.profundidade_cadeia)).toEqual([5, 5]);
  });

  it.each([1, 2, 3, 4])(
    'cadeia de %i salto(s) para tras tem profundidade saltos + 1',
    async (saltos) => {
      const cadeia = await cadeiaDe(saltos + 1);

      const { resultado } = await listarComCasoDeUso({ cursor: String(cadeia[saltos - 1].id) });

      expect(resultado.itens).toHaveLength(1);
      expect(resultado.itens[0]).toMatchObject({
        id: Number(cadeia[saltos].id),
        escalonamento_anterior: { id: Number(cadeia[saltos - 1].id) },
        profundidade_cadeia: saltos + 1,
      });
    },
  );

  it('cadeia mais longa que o maximo para em 5', async () => {
    const cadeia = await cadeiaDe(8);

    const { resultado } = await listarComCasoDeUso();

    expect(resultado.itens.map((item) => item.profundidade_cadeia)).toEqual([
      1, 2, 3, 4, 5, 5, 5, 5,
    ]);
    expect(resultado.total).toBe(cadeia.length);
  });

  it('anterior apontado que nao existe sai nulo, com profundidade 1', async () => {
    await novoEscalonamento({ campoEscalonadoId: 987654n });

    const { resultado } = await listarComCasoDeUso();

    expect(resultado.itens[0]).toMatchObject({
      campo_escalonado_id: 987654,
      escalonamento_anterior: null,
      profundidade_cadeia: 1,
    });
  });

  it('anterior no meio da cadeia que nao existe interrompe a contagem', async () => {
    const orfao = await novoEscalonamento({ campoEscalonadoId: 987654n });
    await novoEscalonamento({ campoEscalonadoId: orfao.id });

    const { resultado } = await listarComCasoDeUso();

    expect(resultado.itens.map((item) => item.profundidade_cadeia)).toEqual([1, 2]);
  });

  it('filtros de origem e destino combinados com cursor seguem em ordem de id', async () => {
    const alvos: Escalonamento[] = [];
    for (let i = 0; i < 3; i += 1) {
      alvos.push(await novoEscalonamento({ nivelOrigem: 'N2', nivelDestino: 'N3' }));
      await novoEscalonamento({ nivelOrigem: 'N2', nivelDestino: 'N4' });
      await novoEscalonamento({ nivelOrigem: 'N1', nivelDestino: 'N3' });
    }

    const { escalonamentos } = await consulta.listar({
      nivelOrigem: 'N2',
      nivelDestino: 'N3',
      cursor: Number(alvos[0].id),
      quantidade: 10,
    });

    expect(escalonamentos.map((item) => item.id)).toEqual([alvos[1].id, alvos[2].id]);
  });

  it('devolve no maximo a quantidade pedida', async () => {
    await cadeiaDe(4);

    const { escalonamentos } = await consulta.listar({ cursor: null, quantidade: 3 });

    expect(escalonamentos).toHaveLength(3);
  });

  describe('teto de comandos SQL', () => {
    it(`fica em ate ${TETO_DE_COMANDOS_SQL} comandos e o caso de uso informa o numero real`, async () => {
      await cadeiaDe(3);

      const { resultado, consultasSql } = await listarComCasoDeUso();

      expect(consultasSql).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
      expect(resultado.consultas_sql).toBe(consultasSql);
    });

    it('nao cresce com mais escalonamentos nem com cadeias mais longas', async () => {
      await cadeiaDe(2);
      const comPoucos = await listarComCasoDeUso();
      await cadeiaDe(20);

      const comPaginaCheia = await listarComCasoDeUso();

      expect(comPaginaCheia.resultado.total).toBe(15);
      expect(comPaginaCheia.consultasSql).toBe(comPoucos.consultasSql);
    });
  });
});
