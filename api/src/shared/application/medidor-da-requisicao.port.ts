export interface Medicao {
  readonly tempoMs: number;
  readonly consultasSql: number;
}

export interface MedidorDaRequisicao {
  medir(): Medicao;
}

export const MEDIDOR_DA_REQUISICAO = Symbol('MedidorDaRequisicao');
