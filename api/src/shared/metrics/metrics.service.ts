import { Injectable } from '@nestjs/common';
import { Histogram, Registry, collectDefaultMetrics } from '@prometheus-io/client';

export interface RequisicaoObservada {
  readonly metodo: string;
  readonly rota: string;
  readonly status: number;
  readonly duracaoSegundos: number;
  readonly comandosSql: number | undefined;
}

@Injectable()
export class MetricsService {
  private readonly registro = new Registry();

  private readonly duracao = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duracao das requisicoes HTTP',
    labelNames: ['method', 'route', 'status'] as const,
    buckets: [0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [this.registro],
  });

  private readonly comandosSql = new Histogram({
    name: 'http_request_sql_commands',
    help: 'Comandos SQL emitidos por requisicao',
    labelNames: ['route', 'status'] as const,
    buckets: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 15, 25, 50, 100, 150],
    registers: [this.registro],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registro });
  }

  observar(requisicao: RequisicaoObservada): void {
    const status = String(requisicao.status);

    this.duracao.observe(
      { method: requisicao.metodo, route: requisicao.rota, status },
      requisicao.duracaoSegundos,
    );

    if (requisicao.comandosSql !== undefined) {
      this.comandosSql.observe({ route: requisicao.rota, status }, requisicao.comandosSql);
    }
  }

  get tipoDeConteudo(): string {
    return this.registro.contentType;
  }

  exportar(): Promise<string> {
    return this.registro.metrics();
  }
}
