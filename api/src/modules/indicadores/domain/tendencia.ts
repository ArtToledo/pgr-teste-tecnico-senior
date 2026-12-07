export const TENDENCIA_ESTAVEL = 'ESTAVEL';
export const TENDENCIA_DE_MELHORA = 'MELHORA';
export const TENDENCIA_DE_QUEDA = 'QUEDA';

const FOLGA_DO_OEE = 0.5;
const CHAVES_DA_TENDENCIA = ['tendencia', 'trend'] as const;

type Leitura = { tipo: 'lida'; tendencia: string } | { tipo: 'ausente' } | { tipo: 'ilegivel' };

export function tendenciaDoSnapshot(
  kpiJson: string | null,
  oeeAtual: number,
  oeeAnterior: number | null,
): string {
  const leitura = lerTendencia(kpiJson);

  switch (leitura.tipo) {
    case 'lida':
      return leitura.tendencia;
    case 'ausente':
      return TENDENCIA_ESTAVEL;
    case 'ilegivel':
      return tendenciaPelaVariacaoDoOee(oeeAtual, oeeAnterior);
  }
}

function lerTendencia(kpiJson: string | null): Leitura {
  if (!kpiJson?.trim()) {
    return { tipo: 'ausente' };
  }

  let documento: unknown;
  try {
    documento = JSON.parse(kpiJson);
  } catch {
    return { tipo: 'ilegivel' };
  }

  if (typeof documento !== 'object' || documento === null || Array.isArray(documento)) {
    return { tipo: 'ausente' };
  }

  const chave = CHAVES_DA_TENDENCIA.find((candidata) => Object.hasOwn(documento, candidata));

  if (!chave) {
    return { tipo: 'ausente' };
  }

  const valor: unknown = (documento as Record<string, unknown>)[chave];

  if (valor === null) {
    return { tipo: 'ausente' };
  }

  if (typeof valor !== 'string') {
    return { tipo: 'ilegivel' };
  }

  return valor.trim() ? { tipo: 'lida', tendencia: valor } : { tipo: 'ausente' };
}

function tendenciaPelaVariacaoDoOee(oeeAtual: number, oeeAnterior: number | null): string {
  if (oeeAnterior === null || oeeAnterior < 0) {
    return TENDENCIA_ESTAVEL;
  }

  if (oeeAtual > oeeAnterior + FOLGA_DO_OEE) {
    return TENDENCIA_DE_MELHORA;
  }

  if (oeeAtual < oeeAnterior - FOLGA_DO_OEE) {
    return TENDENCIA_DE_QUEDA;
  }

  return TENDENCIA_ESTAVEL;
}
