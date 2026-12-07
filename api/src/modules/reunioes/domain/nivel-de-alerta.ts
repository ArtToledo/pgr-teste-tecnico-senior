export type NivelDeAlerta = 'NORMAL' | 'MODERADO' | 'ALTO';

export interface OcorrenciasDaReuniao {
  readonly totalPiaps: number;
  readonly totalTop3: number;
  readonly totalPlanosAbertos: number;
  readonly totalPlanosVermelhos: number;
}

export function nivelDeAlerta(_ocorrencias: OcorrenciasDaReuniao): NivelDeAlerta {
  throw new Error('nivelDeAlerta ainda nao implementado');
}
