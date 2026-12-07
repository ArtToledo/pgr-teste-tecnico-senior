import { interpretarDecimal } from './decimal-textual';

export interface DadosDaMedicao {
  readonly real: number | null;
  readonly overrideValor: string | null;
}

export class MedicaoDeIndicador {
  private constructor(
    readonly real: number,
    readonly overrideValor: number | null,
  ) {}

  static restaurar(dados: DadosDaMedicao): MedicaoDeIndicador {
    return new MedicaoDeIndicador(dados.real ?? 0, interpretarDecimal(dados.overrideValor));
  }

  get valorEfetivo(): number {
    return this.overrideValor ?? this.real;
  }
}
