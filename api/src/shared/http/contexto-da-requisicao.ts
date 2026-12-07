import { AsyncLocalStorage } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';
import { type Medicao, type MedidorDaRequisicao } from '@/shared/application';

interface EstadoDaRequisicao {
  readonly inicio: number;
  comandosSql: number;
}

export class ContextoDaRequisicao implements MedidorDaRequisicao {
  private readonly armazenamento = new AsyncLocalStorage<EstadoDaRequisicao>();

  executar<T>(tarefa: () => T, _dono?: object): T {
    return this.armazenamento.run({ inicio: performance.now(), comandosSql: 0 }, tarefa);
  }

  registrarComandoSql(): void {
    const estado = this.armazenamento.getStore();

    if (estado) {
      estado.comandosSql += 1;
    }
  }

  medir(): Medicao {
    const estado = this.armazenamento.getStore();

    if (!estado) {
      return { tempoMs: 0, consultasSql: 0 };
    }

    return {
      tempoMs: Math.round(performance.now() - estado.inicio),
      consultasSql: estado.comandosSql,
    };
  }

  comandosSqlDe(_dono: object): number | undefined {
    throw new Error('nao implementado');
  }
}
