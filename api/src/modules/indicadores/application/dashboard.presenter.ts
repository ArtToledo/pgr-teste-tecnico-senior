import { type CorDoSemaforo, type SaudeOperacional } from '../domain';
import { type DashboardDaPlanta } from './dashboard-da-planta';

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

export function apresentarDashboard(_dashboard: DashboardDaPlanta): RespostaDoDashboard {
  throw new Error('nao implementado');
}
