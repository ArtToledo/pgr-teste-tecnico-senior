import { type DadosDoIndicador, type MetaCadastrada } from '@/modules/indicadores/domain';

export interface PlantaDoDashboard {
  readonly id: number;
  readonly nome: string;
  readonly codigo: string;
}

export interface MedicaoRegistrada {
  readonly id: bigint;
  readonly indicadorId: number | null;
  readonly real: number | null;
  readonly acumulado: number | null;
  readonly overrideValor: string | null;
  readonly origem: string | null;
  readonly meta: MetaCadastrada | null;
}

export interface SnapshotRegistrado {
  readonly id: bigint;
  readonly plantaId: number | null;
  readonly periodo: Date | null;
  readonly delay: number | null;
  readonly speedLoss: number | null;
  readonly waste: number | null;
  readonly oee: number | null;
  readonly kpiJson: string | null;
  readonly recalculado: boolean | null;
  readonly medicoesDoDia: readonly MedicaoRegistrada[];
}

export interface DadosDoDashboard {
  readonly planta: PlantaDoDashboard;
  readonly snapshots: readonly SnapshotRegistrado[];
  readonly indicadores: readonly DadosDoIndicador[];
}

export interface ConsultaDoDashboardPort {
  carregar(plantaId: number, quantidadeDeSnapshots: number): Promise<DadosDoDashboard | null>;
}

export const CONSULTA_DO_DASHBOARD = Symbol('ConsultaDoDashboard');
