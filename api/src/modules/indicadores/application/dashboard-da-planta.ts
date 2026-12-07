import { type Medicao } from '@/shared/application';
import { type CorDoSemaforo, type SaudeOperacional } from '@/modules/indicadores/domain';
import { type PlantaDoDashboard } from './consulta-do-dashboard.port';

export interface KpiDoDashboard {
  readonly medicaoId: bigint;
  readonly indicadorId: number;
  readonly nome: string;
  readonly unidade: string;
  readonly real: number;
  readonly acumulado: number;
  readonly overrideValor: number | null;
  readonly valorEfetivo: number;
  readonly meta: number;
  readonly tipoPeriodo: string;
  readonly origem: string;
  readonly semaforo: CorDoSemaforo;
}

export interface SnapshotDoDashboard {
  readonly id: bigint;
  readonly plantaId: number;
  readonly periodo: Date | null;
  readonly delay: number;
  readonly speedLoss: number;
  readonly waste: number;
  readonly oee: number;
  readonly tendencia: string;
  readonly recalculado: boolean;
  readonly kpis: readonly KpiDoDashboard[];
}

export interface DashboardDaPlanta {
  readonly planta: PlantaDoDashboard;
  readonly medicao: Medicao;
  readonly snapshots: readonly SnapshotDoDashboard[];
  readonly saudeOperacional: SaudeOperacional | null;
}
