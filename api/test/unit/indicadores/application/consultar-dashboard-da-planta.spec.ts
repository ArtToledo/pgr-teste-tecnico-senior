import {
  apresentarDashboard,
  ConsultarDashboardDaPlanta,
  type DadosDoDashboard,
  ErroDePlantaInexistente,
  type MedicaoRegistrada,
  type PedidoDeDashboard,
  type RespostaDoDashboard,
  type SnapshotRegistrado,
} from '@/modules/indicadores/application';
import { ErroDeParametroInvalido } from '@/shared/application';
import { MedidorFixo } from '@test/fakes';
import { ConsultaDoDashboardEmMemoria } from '@test/fakes/indicadores/consulta-do-dashboard-em-memoria';

const PLANTA = { id: 1, nome: 'Planta Campinas', codigo: 'CPS' };

const DELAY = {
  id: 1,
  nome: 'Delay',
  unidade: '%',
  meta: 8,
  limiteVerde: 4,
  limiteAmarelo: 8,
};
const OEE = { id: 4, nome: 'OEE', unidade: '%', meta: 85, limiteVerde: 85, limiteAmarelo: 75 };

function medicao(dados: Partial<MedicaoRegistrada> & { id: bigint }): MedicaoRegistrada {
  return {
    indicadorId: DELAY.id,
    real: 3,
    acumulado: 3,
    overrideValor: null,
    origem: 'TELEMETRIA',
    meta: null,
    ...dados,
  };
}

function snapshot(dados: Partial<SnapshotRegistrado> & { id: bigint }): SnapshotRegistrado {
  return {
    plantaId: PLANTA.id,
    periodo: new Date('2026-03-10T00:00:00.000Z'),
    delay: 3,
    speedLoss: 4,
    waste: 2,
    oee: 86,
    kpiJson: '{"tendencia":"ESTAVEL"}',
    recalculado: false,
    medicoesDoDia: [],
    ...dados,
  };
}

function dashboard(dados: Partial<DadosDoDashboard> = {}): DadosDoDashboard {
  return { planta: PLANTA, snapshots: [], indicadores: [DELAY, OEE], ...dados };
}

describe('ConsultarDashboardDaPlanta', () => {
  let consulta: ConsultaDoDashboardEmMemoria;

  const consultar = async (pedido: PedidoDeDashboard): Promise<RespostaDoDashboard> => {
    const casoDeUso = new ConsultarDashboardDaPlanta(
      consulta,
      new MedidorFixo({ tempoMs: 12, consultasSql: 5 }),
    );
    return apresentarDashboard(await casoDeUso.execute(pedido));
  };

  beforeEach(() => {
    consulta = new ConsultaDoDashboardEmMemoria();
  });

  describe('montagem da resposta', () => {
    beforeEach(() => {
      consulta.registrar(
        dashboard({
          snapshots: [
            snapshot({
              id: 12n,
              periodo: new Date('2026-03-10T00:00:00.000Z'),
              delay: 9,
              speedLoss: 7,
              waste: 5,
              oee: 70,
              kpiJson: '{"tendencia":"QUEDA"}',
              recalculado: true,
              medicoesDoDia: [
                medicao({
                  id: 101n,
                  indicadorId: DELAY.id,
                  real: 3,
                  acumulado: 9,
                  meta: { valor: '6,5', tipoPeriodo: 'SEMANA' },
                }),
                medicao({
                  id: 102n,
                  indicadorId: OEE.id,
                  real: 90,
                  acumulado: 88,
                  overrideValor: '72,5',
                  origem: 'MANUAL',
                  meta: { valor: 'n/d', tipoPeriodo: null },
                }),
                medicao({
                  id: 103n,
                  indicadorId: 99,
                  real: 50,
                  acumulado: null,
                  overrideValor: 'lixo',
                  origem: null,
                }),
              ],
            }),
            snapshot({
              id: 11n,
              periodo: new Date('2026-03-09T00:00:00.000Z'),
              delay: 9,
              speedLoss: 7,
              waste: 5,
              oee: 80,
              kpiJson: '{"tendencia":7}',
            }),
          ],
        }),
      );
    });

    it('monta planta, medicao da requisicao, snapshots com kpis e saude operacional', async () => {
      const resposta = await consultar({ plantaId: '1' });

      expect(resposta).toEqual({
        planta: { id: 1, nome: 'Planta Campinas', codigo: 'CPS' },
        tempo_ms: 12,
        consultas_sql: 5,
        snapshots: [
          {
            id: 12,
            planta_id: 1,
            periodo: '2026-03-10',
            delay: 9,
            speed_loss: 7,
            waste: 5,
            oee: 70,
            tendencia: 'QUEDA',
            recalculado: true,
            kpis: [
              {
                medicao_id: 101,
                indicador_id: 1,
                nome: 'Delay',
                unidade: '%',
                real: 3,
                acumulado: 9,
                override_valor: null,
                valor_efetivo: 3,
                meta: 6.5,
                tipo_periodo: 'SEMANA',
                origem: 'TELEMETRIA',
                semaforo: 'VERDE',
              },
              {
                medicao_id: 102,
                indicador_id: 4,
                nome: 'OEE',
                unidade: '%',
                real: 90,
                acumulado: 88,
                override_valor: 72.5,
                valor_efetivo: 72.5,
                meta: 85,
                tipo_periodo: 'DIA',
                origem: 'MANUAL',
                semaforo: 'VERMELHO',
              },
              {
                medicao_id: 103,
                indicador_id: 99,
                nome: 'Desconhecido',
                unidade: '%',
                real: 50,
                acumulado: 0,
                override_valor: null,
                valor_efetivo: 50,
                meta: 0,
                tipo_periodo: 'DIA',
                origem: 'SISTEMA',
                semaforo: 'VERDE',
              },
            ],
          },
          {
            id: 11,
            planta_id: 1,
            periodo: '2026-03-09',
            delay: 9,
            speed_loss: 7,
            waste: 5,
            oee: 80,
            tendencia: 'MELHORA',
            recalculado: false,
            kpis: [],
          },
        ],
        saude_operacional: 'CRITICO_ESCALONAR_N4',
      });
    });

    it('mantem a ordem dos campos do legado, com o campo aditivo por ultimo', async () => {
      const resposta = await consultar({ plantaId: '1' });

      expect(Object.keys(resposta)).toEqual([
        'planta',
        'tempo_ms',
        'consultas_sql',
        'snapshots',
        'saude_operacional',
      ]);
      expect(Object.keys(resposta.snapshots[0])).toEqual([
        'id',
        'planta_id',
        'periodo',
        'delay',
        'speed_loss',
        'waste',
        'oee',
        'tendencia',
        'recalculado',
        'kpis',
      ]);
      expect(Object.keys(resposta.snapshots[0].kpis[0])).toEqual([
        'medicao_id',
        'indicador_id',
        'nome',
        'unidade',
        'real',
        'acumulado',
        'override_valor',
        'valor_efetivo',
        'meta',
        'tipo_periodo',
        'origem',
        'semaforo',
      ]);
    });

    it('ids BIGINT saem como number', async () => {
      const resposta = await consultar({ plantaId: '1' });

      expect(typeof resposta.snapshots[0].id).toBe('number');
      expect(typeof resposta.snapshots[0].kpis[0].medicao_id).toBe('number');
    });
  });

  it('colunas nulas do snapshot saem com os padroes do legado', async () => {
    consulta.registrar(
      dashboard({
        snapshots: [
          snapshot({
            id: 1n,
            periodo: null,
            delay: null,
            speedLoss: null,
            waste: null,
            oee: null,
            kpiJson: null,
            recalculado: null,
          }),
        ],
      }),
    );

    const [resposta] = (await consultar({ plantaId: '1' })).snapshots;

    expect(resposta).toMatchObject({
      periodo: '',
      delay: 0,
      speed_loss: 0,
      waste: 0,
      oee: 0,
      tendencia: 'ESTAVEL',
      recalculado: false,
    });
  });

  it('janela vazia devolve lista vazia e saude operacional nula', async () => {
    consulta.registrar(dashboard());

    const resposta = await consultar({ plantaId: '1' });

    expect(resposta.snapshots).toEqual([]);
    expect(resposta.saude_operacional).toBeNull();
  });

  describe('400 com ID de planta invalido', () => {
    it.each([['abc'], [''], ['   '], ['-1'], ['1.5'], ['1a'], [undefined]])(
      'plantaId %p',
      async (plantaId) => {
        await expect(consultar({ plantaId })).rejects.toThrow(
          new ErroDeParametroInvalido('ID de planta inválido'),
        );
      },
    );

    it('acima do maior INTEGER do banco, sem consultar o banco', async () => {
      await expect(consultar({ plantaId: '2147483648' })).rejects.toThrow(
        new ErroDeParametroInvalido('ID de planta inválido'),
      );
      expect(consulta.quantidadesPedidas).toEqual([]);
    });

    it('o erro nao leva detalhes, como o legado', async () => {
      const erro = await consultar({ plantaId: 'x' }).catch((falha: unknown) => falha);

      expect(erro).toBeInstanceOf(ErroDeParametroInvalido);
      expect((erro as ErroDeParametroInvalido).detalhes).toEqual({});
    });
  });

  it('o maior INTEGER do banco ainda e um ID valido', async () => {
    await expect(consultar({ plantaId: '2147483647' })).rejects.toThrow(ErroDePlantaInexistente);
  });

  it('aceita espacos em volta do ID, como o legado', async () => {
    consulta.registrar(dashboard());

    const resposta = await consultar({ plantaId: ' 1 ' });

    expect(resposta.planta.id).toBe(1);
  });

  it('404 quando a planta nao existe', async () => {
    const erro = await consultar({ plantaId: '7' }).catch((falha: unknown) => falha);

    expect(erro).toBeInstanceOf(ErroDePlantaInexistente);
    expect(erro).toMatchObject({ message: 'Planta não encontrada', httpStatus: 404, detalhes: {} });
  });

  describe('dias e tolerante: fora de 1 a 30 ou ilegivel vale o padrao 10', () => {
    beforeEach(() => {
      consulta.registrar(dashboard());
    });

    it.each([
      [undefined, 10],
      ['', 10],
      ['0', 10],
      ['1', 1],
      ['30', 30],
      ['31', 10],
      ['-5', 10],
      ['abc', 10],
      ['2.5', 10],
      [' 7 ', 7],
      ['+7', 7],
      [['5', '6'], 10],
    ])('dias %p pede %p snapshots', async (dias, esperado) => {
      await consultar({ plantaId: '1', dias });

      expect(consulta.quantidadesPedidas).toEqual([esperado]);
    });
  });
});
