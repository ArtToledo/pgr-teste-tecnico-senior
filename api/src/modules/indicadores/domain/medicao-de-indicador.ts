export interface DadosDaMedicao {
  readonly real: number | null;
  readonly overrideValor: string | null;
}

export class MedicaoDeIndicador {
  readonly real = 0;
  readonly overrideValor: number | null = null;

  static restaurar(_dados: DadosDaMedicao): MedicaoDeIndicador {
    throw new Error('MedicaoDeIndicador ainda nao implementada');
  }

  get valorEfetivo(): number {
    throw new Error('MedicaoDeIndicador ainda nao implementada');
  }
}
