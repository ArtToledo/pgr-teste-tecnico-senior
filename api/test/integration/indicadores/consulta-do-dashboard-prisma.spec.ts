import { type Planta, Prisma } from '@/generated/prisma/client';
import {
  apresentarDashboard,
  ConsultarDashboardDaPlanta,
  type DadosDoDashboard,
} from '@/modules/indicadores/application';
import { ConsultaDoDashboardPrisma } from '@/modules/indicadores/infrastructure';
import { dia, MassaDeTeste } from '@test/builders';
import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';

const TETO_DE_COMANDOS_SQL = 5;
const DELAY = 1;
const OEE = 4;

describe('ConsultaDoDashboardPrisma', () => {
  let banco: BancoDeTeste;
  let massa: MassaDeTeste;
  let adaptador: ConsultaDoDashboardPrisma;
  let planta: Planta;

  const carregar = async (plantaId: number, quantidade = 10): Promise<DadosDoDashboard> => {
    const dados = await adaptador.carregar(plantaId, quantidade);

    if (!dados) {
      throw new Error(`planta ${plantaId} deveria existir`);
    }

    return dados;
  };

  const idsDasMedicoes = (dados: DadosDoDashboard, posicao = 0) =>
    dados.snapshots[posicao].medicoesDoDia.map((medicao) => Number(medicao.id));

  beforeAll(() => {
    banco = abrirBancoDeTeste();
    adaptador = new ConsultaDoDashboardPrisma(banco.prisma);
  });

  beforeEach(async () => {
    await limparBanco(banco.prisma);
    massa = new MassaDeTeste(banco.prisma);
    await massa.indicadoresDoLegado();
    planta = await massa.planta({ nome: 'Planta Campinas', codigo: 'CPS' });
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  it('planta inexistente devolve nulo com um unico comando SQL', async () => {
    const { resultado, consultasSql } = await contarComandosSql(banco.contexto, () =>
      adaptador.carregar(999, 10),
    );

    expect(resultado).toBeNull();
    expect(consultasSql).toBe(1);
  });

  it('devolve a planta, as definicoes de indicador e os snapshots em periodo DESC, id DESC, cortados na quantidade', async () => {
    const mesmoDiaAntigo = await massa.snapshot({
      plantaId: planta.id,
      periodo: dia('2026-03-09'),
    });
    const maisRecente = await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-10') });
    const mesmoDiaNovo = await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-09') });
    await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-01') });
    const outraPlanta = await massa.planta();
    await massa.snapshot({ plantaId: outraPlanta.id, periodo: dia('2026-03-11') });

    const dados = await carregar(planta.id, 3);

    expect(dados.planta).toEqual({ id: planta.id, nome: 'Planta Campinas', codigo: 'CPS' });
    expect(dados.indicadores.map((indicador) => indicador.nome)).toEqual([
      'Delay',
      'Speed Loss',
      'Waste',
      'OEE',
    ]);
    expect(dados.snapshots.map((snapshot) => snapshot.id)).toEqual([
      maisRecente.id,
      mesmoDiaNovo.id,
      mesmoDiaAntigo.id,
    ]);
  });

  it('entrega o snapshot com o kpi_json como texto e as colunas como estao no banco', async () => {
    await massa.snapshot({
      plantaId: planta.id,
      delay: 4.25,
      speedLoss: 3.5,
      waste: 1.75,
      oee: 88.5,
      kpiJson: { trend: 'QUEDA' },
      recalculado: true,
    });

    const [snapshot] = (await carregar(planta.id)).snapshots;

    expect(snapshot).toMatchObject({
      plantaId: planta.id,
      periodo: dia(),
      delay: 4.25,
      speedLoss: 3.5,
      waste: 1.75,
      oee: 88.5,
      recalculado: true,
      medicoesDoDia: [],
    });
    expect(JSON.parse(snapshot.kpiJson ?? '')).toEqual({ trend: 'QUEDA' });
  });

  it('kpi_json nulo chega como nulo', async () => {
    await massa.snapshot({ plantaId: planta.id, kpiJson: Prisma.DbNull });

    const [snapshot] = (await carregar(planta.id)).snapshots;

    expect(snapshot.kpiJson).toBeNull();
  });

  it('corta as medicoes do dia nas 8 de menor id, mesmo com a ordem fisica embaralhada', async () => {
    await massa.snapshot({ plantaId: planta.id });
    for (let i = 0; i < 10; i += 1) {
      await massa.medicao({ plantaId: planta.id, indicadorId: DELAY, real: i });
    }
    await banco.prisma
      .$executeRaw`UPDATE indicador_valor SET origem = 'REPROCESSADO' WHERE id <= 3`;

    const dados = await carregar(planta.id);

    expect(idsDasMedicoes(dados)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('so traz medicoes da planta e do dia de cada snapshot', async () => {
    const outraPlanta = await massa.planta();
    await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-10') });
    await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-09') });
    const doDia10 = await massa.medicao({
      plantaId: planta.id,
      indicadorId: DELAY,
      periodo: dia('2026-03-10'),
    });
    const doDia9 = await massa.medicao({
      plantaId: planta.id,
      indicadorId: OEE,
      periodo: dia('2026-03-09'),
    });
    await massa.medicao({ plantaId: planta.id, indicadorId: DELAY, periodo: dia('2026-03-08') });
    await massa.medicao({
      plantaId: outraPlanta.id,
      indicadorId: DELAY,
      periodo: dia('2026-03-10'),
    });

    const dados = await carregar(planta.id);

    expect(idsDasMedicoes(dados, 0)).toEqual([Number(doDia10.id)]);
    expect(idsDasMedicoes(dados, 1)).toEqual([Number(doDia9.id)]);
  });

  it('com mais de uma reuniao da planta no mesmo dia, o corte de 8 e por dia, nao por reuniao', async () => {
    const primeira = await massa.reuniao({ plantaId: planta.id });
    const segunda = await massa.reuniao({ plantaId: planta.id });
    await massa.snapshot({ plantaId: planta.id });
    await massa.snapshot({ plantaId: planta.id });
    for (const reuniao of [primeira, segunda]) {
      for (let i = 0; i < 5; i += 1) {
        await massa.medicao({ plantaId: planta.id, indicadorId: DELAY, reuniaoId: reuniao.id });
      }
    }

    const dados = await carregar(planta.id);

    expect(idsDasMedicoes(dados, 0)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(idsDasMedicoes(dados, 1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('entrega a medicao com os campos crus e o override como texto', async () => {
    await massa.snapshot({ plantaId: planta.id });
    await massa.medicao({
      plantaId: planta.id,
      indicadorId: OEE,
      real: 81.5,
      acumulado: 79.25,
      overrideValor: '72,5',
      origem: 'MANUAL',
    });

    const [medicao] = (await carregar(planta.id)).snapshots[0].medicoesDoDia;

    expect(medicao).toEqual({
      id: 1n,
      indicadorId: OEE,
      real: 81.5,
      acumulado: 79.25,
      overrideValor: '72,5',
      origem: 'MANUAL',
      meta: null,
    });
  });

  describe('meta do dia', () => {
    beforeEach(async () => {
      await massa.snapshot({ plantaId: planta.id });
      await massa.medicao({ plantaId: planta.id, indicadorId: DELAY });
    });

    it('usa a de menor id para (planta, indicador, periodo), mesmo com a ordem fisica embaralhada', async () => {
      await massa.meta({
        plantaId: planta.id,
        indicadorId: DELAY,
        valor: '6,5',
        tipoPeriodo: 'SEMANA',
      });
      await massa.meta({ plantaId: planta.id, indicadorId: DELAY, valor: '9', tipoPeriodo: 'MES' });
      await banco.prisma
        .$executeRaw`UPDATE meta_indicador SET tipo_periodo = 'SEMANA' WHERE id = 1`;

      const [medicao] = (await carregar(planta.id)).snapshots[0].medicoesDoDia;

      expect(medicao.meta).toEqual({ valor: '6,5', tipoPeriodo: 'SEMANA' });
    });

    it('ignora meta de outro indicador, de outra planta ou de outro dia', async () => {
      const outraPlanta = await massa.planta();
      await massa.meta({ plantaId: planta.id, indicadorId: OEE, valor: '85' });
      await massa.meta({ plantaId: outraPlanta.id, indicadorId: DELAY, valor: '1' });
      await massa.meta({
        plantaId: planta.id,
        indicadorId: DELAY,
        valor: '2',
        periodo: dia('2026-03-09'),
      });

      const [medicao] = (await carregar(planta.id)).snapshots[0].medicoesDoDia;

      expect(medicao.meta).toBeNull();
    });
  });

  it('janela vazia devolve a planta sem snapshots', async () => {
    const dados = await carregar(planta.id);

    expect(dados.snapshots).toEqual([]);
  });

  describe('com o caso de uso sobre o banco real', () => {
    const consultar = (dias: string) =>
      contarComandosSql(banco.contexto, async () =>
        apresentarDashboard(
          await new ConsultarDashboardDaPlanta(adaptador, banco.contexto).execute({
            plantaId: String(planta.id),
            dias,
          }),
        ),
      );

    it('kpi_json com tendencia ilegivel cai na variacao do OEE do snapshot anterior da lista', async () => {
      await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-10'), oee: 80 });
      await massa.snapshot({
        plantaId: planta.id,
        periodo: dia('2026-03-09'),
        oee: 70,
        kpiJson: { tendencia: 7 },
      });

      const { resultado } = await consultar('10');

      expect(resultado.snapshots.map((snapshot) => snapshot.tendencia)).toEqual([
        'ESTAVEL',
        'QUEDA',
      ]);
    });

    it(`fica em no maximo ${TETO_DE_COMANDOS_SQL} comandos SQL e o numero nao cresce com dias`, async () => {
      for (let diaDoMes = 1; diaDoMes <= 30; diaDoMes += 1) {
        const periodo = dia(`2026-03-${String(diaDoMes).padStart(2, '0')}`);
        await massa.snapshot({ plantaId: planta.id, periodo });
        for (const indicadorId of [DELAY, OEE]) {
          await massa.medicao({ plantaId: planta.id, indicadorId, periodo });
          await massa.meta({ plantaId: planta.id, indicadorId, periodo });
        }
      }

      const umDia = await consultar('1');
      const trintaDias = await consultar('30');

      expect(umDia.resultado.snapshots).toHaveLength(1);
      expect(trintaDias.resultado.snapshots).toHaveLength(30);
      expect(trintaDias.resultado.snapshots.every((snapshot) => snapshot.kpis.length === 2)).toBe(
        true,
      );
      expect(trintaDias.consultasSql).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
      expect(trintaDias.consultasSql).toBe(umDia.consultasSql);
    });

    it('consultas_sql da resposta e o numero real de comandos da requisicao', async () => {
      await massa.snapshot({ plantaId: planta.id });

      const { resultado, consultasSql } = await consultar('10');

      expect(resultado.consultas_sql).toBe(consultasSql);
    });

    it('janela vazia tambem respeita o teto', async () => {
      const { resultado, consultasSql } = await consultar('10');

      expect(resultado.snapshots).toEqual([]);
      expect(resultado.saude_operacional).toBeNull();
      expect(consultasSql).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
    });
  });
});
