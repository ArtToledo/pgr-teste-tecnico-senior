export type NivelDeAlerta = 'NORMAL' | 'MODERADO' | 'ALTO';

export interface OcorrenciasDaReuniao {
  readonly totalPiaps: number;
  readonly totalTop3: number;
  readonly totalPlanosAbertos: number;
  readonly totalPlanosVermelhos: number;
}

export function nivelDeAlerta(ocorrencias: OcorrenciasDaReuniao): NivelDeAlerta {
  if (ocorrencias.totalTop3 >= 2 || ocorrencias.totalPlanosVermelhos >= 2) {
    return 'ALTO';
  }

  if (ocorrencias.totalPiaps >= 3 || ocorrencias.totalPlanosAbertos >= 3) {
    return 'MODERADO';
  }

  return 'NORMAL';
}
