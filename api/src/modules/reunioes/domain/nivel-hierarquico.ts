export type CodigoDoNivel = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';

export const TEMPO_ESPERADO_SEM_NIVEL_SEGUNDOS = 900;

export class NivelHierarquico {
  readonly codigo: CodigoDoNivel = 'N1';
  readonly ordem = 0;
  readonly tempoEsperadoSegundos = 0;

  static de(_texto: string | null | undefined): NivelHierarquico | null {
    throw new Error('NivelHierarquico ainda nao implementado');
  }
}

export function ordemDoNivel(_texto: string | null | undefined): number {
  throw new Error('NivelHierarquico ainda nao implementado');
}

export function tempoEsperadoDoNivel(_texto: string | null | undefined): number {
  throw new Error('NivelHierarquico ainda nao implementado');
}
