export type PrioridadeDoPiap = 'P0_IMEDIATA' | 'P1_ALTA' | 'P2_MEDIA' | 'P3_ROTINA';

export interface SinaisDoPiap {
  readonly top3: boolean;
  readonly goAndSee: boolean;
  readonly suporteSolicitado: boolean;
  readonly status: string | null;
  readonly impacto: string | null;
  readonly destinosEscalonados: readonly (string | null)[];
}

export function maiorNivelAtingido(_destinos: readonly (string | null)[]): number {
  throw new Error('prioridade do PIAP ainda nao implementada');
}

export function pontuacaoDoPiap(_sinais: SinaisDoPiap): number {
  throw new Error('prioridade do PIAP ainda nao implementada');
}

export function classificarPrioridade(_pontuacao: number): PrioridadeDoPiap {
  throw new Error('prioridade do PIAP ainda nao implementada');
}

export function prioridadeDoPiap(_sinais: SinaisDoPiap): PrioridadeDoPiap {
  throw new Error('prioridade do PIAP ainda nao implementada');
}
