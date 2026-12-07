export type CodigoDoNivel = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';

export const CODIGOS_DOS_NIVEIS: readonly CodigoDoNivel[] = ['N1', 'N2', 'N3', 'N4', 'N5'];

export const TEMPO_ESPERADO_SEM_NIVEL_SEGUNDOS = 900;

const TEMPO_ESPERADO_SEGUNDOS: Readonly<Record<CodigoDoNivel, number>> = {
  N1: 600,
  N2: 900,
  N3: 1200,
  N4: 1800,
  N5: 2400,
};

export class NivelHierarquico {
  private static readonly porCodigo: ReadonlyMap<string, NivelHierarquico> = new Map(
    CODIGOS_DOS_NIVEIS.map((codigo, indice) => [codigo, new NivelHierarquico(codigo, indice + 1)]),
  );

  private constructor(
    readonly codigo: CodigoDoNivel,
    readonly ordem: number,
  ) {}

  static de(texto: string | null | undefined): NivelHierarquico | null {
    return NivelHierarquico.porCodigo.get(texto?.trim().toUpperCase() ?? '') ?? null;
  }

  get tempoEsperadoSegundos(): number {
    return TEMPO_ESPERADO_SEGUNDOS[this.codigo];
  }
}

export function ordemDoNivel(texto: string | null | undefined): number {
  return NivelHierarquico.de(texto)?.ordem ?? 0;
}

export function tempoEsperadoDoNivel(texto: string | null | undefined): number {
  return NivelHierarquico.de(texto)?.tempoEsperadoSegundos ?? TEMPO_ESPERADO_SEM_NIVEL_SEGUNDOS;
}
