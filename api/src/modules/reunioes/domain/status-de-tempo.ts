export type StatusDeTempo = 'NO_PRAZO' | 'MUITO_CURTA' | 'ACIMA_DO_PREVISTO' | 'ESTOURO_CRITICO';

export function classificarStatusDeTempo(
  _timerSegundos: number | null,
  _nivel: string | null,
): StatusDeTempo {
  throw new Error('classificarStatusDeTempo ainda nao implementado');
}
