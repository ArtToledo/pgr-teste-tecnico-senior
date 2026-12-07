import { formatarData } from '@/shared/domain';
import { type CorDoSemaforo, type SaudeOperacional } from '@/modules/indicadores/domain';
import {
  type DashboardDaPlanta,
  type KpiDoDashboard,
  type SnapshotDoDashboard,
} from './dashboard-da-planta';

export interface KpiApresentado {
  readonly medicao_id: number;
  readonly indicador_id: number;
  readonly nome: string;
  readonly unidade: string;
  readonly real: number;
  readonly acumulado: number;
  readonly override_valor: number | null;
  readonly valor_efetivo: number;
  readonly meta: number;
  readonly tipo_periodo: string;
  readonly origem: string;
  readonly semaforo: CorDoSemaforo;
}

export interface SnapshotApresentado {
  readonly id: number;
  readonly planta_id: number;
  readonly periodo: string;
  readonly delay: number;
  readonly speed_loss: number;
  readonly waste: number;
  readonly oee: number;
  readonly tendencia: string;
  readonly recalculado: boolean;
  readonly kpis: readonly KpiApresentado[];
}

export interface RespostaDoDashboard {
  readonly planta: { readonly id: number; readonly nome: string; readonly codigo: string };
  readonly tempo_ms: number;
  readonly consultas_sql: number;
  readonly snapshots: readonly SnapshotApresentado[];
  readonly saude_operacional: SaudeOperacional | null;
}

export function apresentarDashboard(dashboard: DashboardDaPlanta): RespostaDoDashboard {
  return {
    planta: {
      id: dashboard.planta.id,
      nome: dashboard.planta.nome,
      codigo: dashboard.planta.codigo,
    },
    tempo_ms: dashboard.medicao.tempoMs,
    consultas_sql: dashboard.medicao.consultasSql,
    snapshots: dashboard.snapshots.map(apresentarSnapshot),
    saude_operacional: dashboard.saudeOperacional,
  };
}

function apresentarSnapshot(snapshot: SnapshotDoDashboard): SnapshotApresentado {
  return {
    id: Number(snapshot.id),
    planta_id: snapshot.plantaId,
    periodo: formatarData(snapshot.periodo),
    delay: snapshot.delay,
    speed_loss: snapshot.speedLoss,
    waste: snapshot.waste,
    oee: snapshot.oee,
    tendencia: snapshot.tendencia,
    recalculado: snapshot.recalculado,
    kpis: snapshot.kpis.map(apresentarKpi),
  };
}

function apresentarKpi(kpi: KpiDoDashboard): KpiApresentado {
  return {
    medicao_id: Number(kpi.medicaoId),
    indicador_id: kpi.indicadorId,
    nome: kpi.nome,
    unidade: kpi.unidade,
    real: kpi.real,
    acumulado: kpi.acumulado,
    override_valor: kpi.overrideValor,
    valor_efetivo: kpi.valorEfetivo,
    meta: kpi.meta,
    tipo_periodo: kpi.tipoPeriodo,
    origem: kpi.origem,
    semaforo: kpi.semaforo,
  };
}
