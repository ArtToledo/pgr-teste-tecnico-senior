import { type Medicao, type MedidorDaRequisicao } from '@/shared/application';

export class MedidorFixo implements MedidorDaRequisicao {
  constructor(private readonly medicao: Medicao = { tempoMs: 7, consultasSql: 3 }) {}

  medir(): Medicao {
    return this.medicao;
  }
}
