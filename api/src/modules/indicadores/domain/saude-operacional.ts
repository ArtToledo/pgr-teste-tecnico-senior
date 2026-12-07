import { type CorDoSemaforo } from './indicador';

export type SaudeOperacional =
  'CRITICO_ESCALONAR_N4' | 'ATENCAO_REVISAR_N3' | 'OBSERVACAO_N2' | 'ESTAVEL_N1';

export interface IndicadoresDaJanela {
  readonly mediaOee: number;
  readonly mediaDelay: number;
  readonly mediaSpeedLoss: number;
  readonly mediaWaste: number;
  readonly qtdVermelhos: number;
  readonly qtdAmarelos: number;
  readonly qtdOverrides: number;
}

export interface KpiAvaliado {
  readonly semaforo: CorDoSemaforo;
  readonly overrideValor: number | null;
}

export interface SnapshotAvaliado {
  readonly oee: number;
  readonly delay: number;
  readonly speedLoss: number;
  readonly waste: number;
  readonly kpis: readonly KpiAvaliado[];
}

export function arredondarMeioParaPar(_valor: number, _casas: number): number {
  throw new Error('saude operacional ainda nao implementada');
}

export function pontuacaoDeRisco(_janela: IndicadoresDaJanela): number {
  throw new Error('saude operacional ainda nao implementada');
}

export function classificarRisco(_pontuacao: number): SaudeOperacional {
  throw new Error('saude operacional ainda nao implementada');
}

export function avaliarSaudeOperacional(_janela: IndicadoresDaJanela): SaudeOperacional {
  throw new Error('saude operacional ainda nao implementada');
}

export function saudeOperacionalDaJanela(
  _snapshots: readonly SnapshotAvaliado[],
): SaudeOperacional | null {
  throw new Error('saude operacional ainda nao implementada');
}
