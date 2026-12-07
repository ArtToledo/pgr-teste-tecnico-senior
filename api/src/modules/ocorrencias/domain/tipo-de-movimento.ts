export type TipoDeMovimento =
  | 'ESCALONAMENTO_DIRETO'
  | 'ESCALONAMENTO_ACELERADO'
  | 'ESCALONAMENTO_EMERGENCIAL'
  | 'REABERTURA_MESMO_NIVEL'
  | 'DEVOLUCAO_NIVEL_INFERIOR'
  | 'INDEFINIDO';

export function classificarMovimento(
  _origem: string | null,
  _destino: string | null,
): TipoDeMovimento {
  throw new Error('classificarMovimento ainda nao implementado');
}
