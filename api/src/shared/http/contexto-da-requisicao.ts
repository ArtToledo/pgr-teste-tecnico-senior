import { AsyncLocalStorage } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';
import { type Medicao, type MedidorDaRequisicao } from '@/shared/application';

interface EstadoDaRequisicao {
  readonly inicio: number;
  comandosSql: number;
}

export class ContextoDaRequisicao implements MedidorDaRequisicao {
  private readonly armazenamento = new AsyncLocalStorage<EstadoDaRequisicao>();
  private readonly estadoPorDono = new WeakMap<object, EstadoDaRequisicao>();

  executar<T>(tarefa: () => T, dono?: object): T {
    const estado: EstadoDaRequisicao = { inicio: performance.now(), comandosSql: 0 };

    if (dono) {
      this.estadoPorDono.set(dono, estado);
    }

    return this.armazenamento.run(estado, tarefa);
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

  comandosSqlDe(dono: object): number | undefined {
    return this.estadoPorDono.get(dono)?.comandosSql;
  }
}
