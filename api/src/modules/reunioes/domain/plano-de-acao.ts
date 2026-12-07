export const STATUS_DE_PLANO_ENCERRADO: readonly string[] = ['CONCLUIDO', 'CANCELADO'];
export const SEMAFORO_DE_PLANO_VERMELHO = 'VERMELHO';

export interface SituacaoDoPlano {
  readonly concluido: boolean | null;
  readonly status: string | null;
  readonly semaforo: string | null;
}

export function planoEmAberto(plano: SituacaoDoPlano): boolean {
  return (
    plano.concluido !== true &&
    !STATUS_DE_PLANO_ENCERRADO.includes(plano.status?.toUpperCase() ?? '')
  );
}

export function planoVermelho(plano: SituacaoDoPlano): boolean {
  return planoEmAberto(plano) && plano.semaforo?.toUpperCase() === SEMAFORO_DE_PLANO_VERMELHO;
}
