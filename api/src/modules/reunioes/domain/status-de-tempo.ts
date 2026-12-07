import { tempoEsperadoDoNivel } from './nivel-hierarquico';

export type StatusDeTempo = 'NO_PRAZO' | 'MUITO_CURTA' | 'ACIMA_DO_PREVISTO' | 'ESTOURO_CRITICO';

export const TOLERANCIA_DE_ESTOURO_SEGUNDOS = 300;

export function classificarStatusDeTempo(
  timerSegundos: number | null,
  nivel: string | null,
): StatusDeTempo {
  const cronometrado = timerSegundos ?? 0;
  const esperado = tempoEsperadoDoNivel(nivel);

  if (cronometrado <= 0) {
    return 'NO_PRAZO';
  }

  if (cronometrado > esperado + TOLERANCIA_DE_ESTOURO_SEGUNDOS) {
    return 'ESTOURO_CRITICO';
  }

  if (cronometrado > esperado) {
    return 'ACIMA_DO_PREVISTO';
  }

  return cronometrado < Math.trunc(esperado / 3) ? 'MUITO_CURTA' : 'NO_PRAZO';
}
