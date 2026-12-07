export const TERMOS_DE_LIDERANCA: readonly string[] = ['LIDER', 'COORD', 'FACILIT'];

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

export function ehLiderPresente(presenca: Presenca): boolean {
  const papel = presenca.papel?.toUpperCase() ?? '';

  return presenca.presente === true && TERMOS_DE_LIDERANCA.some((termo) => papel.includes(termo));
}

export function resumirPresenca(presencas: readonly Presenca[]): ResumoDaPresenca {
  const presentes = presencas.filter((presenca) => presenca.presente === true).length;

  return {
    participantes: presencas.length,
    presentes,
    ausentes: presencas.length - presentes,
    lideresPresentes: presencas.filter(ehLiderPresente).length,
  };
}
