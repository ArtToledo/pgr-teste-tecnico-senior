export const PROFUNDIDADE_MAXIMA_DA_CADEIA = 5;

export function profundidadeDaCadeia(
  campoEscalonadoId: number | null,
  anteriores: ReadonlyMap<number, number | null>,
): number {
  let profundidade = 1;
  let anterior = campoEscalonadoId;

  while (
    profundidade < PROFUNDIDADE_MAXIMA_DA_CADEIA &&
    anterior !== null &&
    anterior > 0 &&
    anteriores.has(anterior)
  ) {
    profundidade += 1;
    anterior = anteriores.get(anterior) ?? null;
  }

  return profundidade;
}
