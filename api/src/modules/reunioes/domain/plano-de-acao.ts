export interface SituacaoDoPlano {
  readonly concluido: boolean | null;
  readonly status: string | null;
  readonly semaforo: string | null;
}

export function planoEmAberto(_plano: SituacaoDoPlano): boolean {
  throw new Error('plano de acao ainda nao implementado');
}

export function planoVermelho(_plano: SituacaoDoPlano): boolean {
  throw new Error('plano de acao ainda nao implementado');
}
