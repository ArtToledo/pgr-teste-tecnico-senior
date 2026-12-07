const DECIMAL_COM_VIRGULA_OU_PONTO = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

export function interpretarDecimal(texto: string | null | undefined): number | null {
  const limpo = texto?.trim() ?? '';

  if (!DECIMAL_COM_VIRGULA_OU_PONTO.test(limpo)) {
    return null;
  }

  return Number(limpo.replace(',', '.'));
}
