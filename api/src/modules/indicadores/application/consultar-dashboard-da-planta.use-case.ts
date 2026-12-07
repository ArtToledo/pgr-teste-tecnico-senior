import { Inject, Injectable } from '@nestjs/common';
import {
  ErroDeParametroInvalido,
  lerIdentificador,
  lerInteiroTolerante,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
} from '@/shared/application';
import {
  ErroDePlantaInexistente,
  Indicador,
  MedicaoDeIndicador,
  resolverMetaDoPeriodo,
  saudeOperacionalDaJanela,
  tendenciaDoSnapshot,
} from '@/modules/indicadores/domain';
import {
  CONSULTA_DO_DASHBOARD,
  type ConsultaDoDashboardPort,
  type MedicaoRegistrada,
  type SnapshotRegistrado,
} from './consulta-do-dashboard.port';
import { type KpiDoDashboard, type SnapshotDoDashboard } from './dashboard-da-planta';
import { apresentarDashboard, type RespostaDoDashboard } from './dashboard.presenter';

const DIAS_PADRAO = 10;
const DIAS_MINIMO = 1;
const DIAS_MAXIMO = 30;

const MAIOR_ID_DE_PLANTA = 2_147_483_647;
const INDICADOR_DESCONHECIDO = { nome: 'Desconhecido', unidade: '%', semaforo: 'VERDE' } as const;
const ORIGEM_PADRAO = 'SISTEMA';

export interface ParametrosDoDashboard {
  readonly plantaId: unknown;
  readonly dias?: unknown;
}

type IndicadoresPorId = ReadonlyMap<number, Indicador>;

@Injectable()
export class ConsultarDashboardDaPlantaUseCase {
  constructor(
    @Inject(CONSULTA_DO_DASHBOARD) private readonly consulta: ConsultaDoDashboardPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  async execute(parametros: ParametrosDoDashboard): Promise<RespostaDoDashboard> {
    const dados = await this.consulta.carregar(
      lerIdDaPlanta(parametros.plantaId),
      lerDias(parametros.dias),
    );

    if (!dados) {
      throw new ErroDePlantaInexistente();
    }

    const indicadores = new Map(
      dados.indicadores.map((definicao) => [definicao.id, Indicador.restaurar(definicao)]),
    );
    const snapshots = dados.snapshots.map((snapshot, posicao) =>
      avaliarSnapshot(snapshot, dados.snapshots[posicao - 1], indicadores),
    );

    return apresentarDashboard({
      planta: dados.planta,
      medicao: this.medidor.medir(),
      snapshots,
      saudeOperacional: saudeOperacionalDaJanela(snapshots),
    });
  }
}

function lerIdDaPlanta(valor: unknown): number {
  const idInvalido = () => new ErroDeParametroInvalido('ID de planta inválido');
  const plantaId = lerIdentificador(valor, idInvalido);

  if (plantaId > MAIOR_ID_DE_PLANTA) {
    throw idInvalido();
  }

  return plantaId;
}

function lerDias(valor: unknown): number {
  const dias = lerInteiroTolerante(valor);

  return dias !== undefined && dias >= DIAS_MINIMO && dias <= DIAS_MAXIMO ? dias : DIAS_PADRAO;
}

function avaliarSnapshot(
  registrado: SnapshotRegistrado,
  anterior: SnapshotRegistrado | undefined,
  indicadores: IndicadoresPorId,
): SnapshotDoDashboard {
  const oee = registrado.oee ?? 0;
  const oeeAnterior = anterior ? (anterior.oee ?? 0) : null;

  return {
    id: registrado.id,
    plantaId: registrado.plantaId ?? 0,
    periodo: registrado.periodo,
    delay: registrado.delay ?? 0,
    speedLoss: registrado.speedLoss ?? 0,
    waste: registrado.waste ?? 0,
    oee,
    tendencia: tendenciaDoSnapshot(registrado.kpiJson, oee, oeeAnterior),
    recalculado: registrado.recalculado ?? false,
    kpis: registrado.medicoesDoDia.map((medicao) => avaliarKpi(medicao, indicadores)),
  };
}

function avaliarKpi(registrada: MedicaoRegistrada, indicadores: IndicadoresPorId): KpiDoDashboard {
  const indicador =
    registrada.indicadorId === null ? undefined : indicadores.get(registrada.indicadorId);
  const medicao = MedicaoDeIndicador.restaurar(registrada);
  const { meta, tipoPeriodo } = resolverMetaDoPeriodo(registrada.meta, indicador ?? null);

  return {
    medicaoId: registrada.id,
    indicadorId: registrada.indicadorId ?? 0,
    nome: indicador?.nome ?? INDICADOR_DESCONHECIDO.nome,
    unidade: indicador?.unidade ?? INDICADOR_DESCONHECIDO.unidade,
    real: medicao.real,
    acumulado: registrada.acumulado ?? 0,
    overrideValor: medicao.overrideValor,
    valorEfetivo: medicao.valorEfetivo,
    meta,
    tipoPeriodo,
    origem: registrada.origem ?? ORIGEM_PADRAO,
    semaforo: indicador?.classificar(medicao.valorEfetivo) ?? INDICADOR_DESCONHECIDO.semaforo,
  };
}
