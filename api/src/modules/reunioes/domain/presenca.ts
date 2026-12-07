export interface Presenca {
  readonly presente: boolean | null;
  readonly papel: string | null;
}

export interface ResumoDaPresenca {
  readonly participantes: number;
  readonly presentes: number;
  readonly ausentes: number;
  readonly lideresPresentes: number;
}

export function ehLiderPresente(_presenca: Presenca): boolean {
  throw new Error('presenca ainda nao implementada');
}

export function resumirPresenca(_presencas: readonly Presenca[]): ResumoDaPresenca {
  throw new Error('presenca ainda nao implementada');
}
