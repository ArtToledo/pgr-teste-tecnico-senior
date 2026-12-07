import { Injectable, type OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { type FastifyInstance } from 'fastify';
import { ContextoDaRequisicao } from '@/shared/http';
import { MetricsService } from './metrics.service';

export const ROTA_NAO_ENCONTRADA = 'nao_encontrada';

@Injectable()
export class ColetorDeMetricasHttp implements OnModuleInit {
  constructor(
    private readonly adaptador: HttpAdapterHost,
    private readonly contexto: ContextoDaRequisicao,
    private readonly metricas: MetricsService,
  ) {}

  onModuleInit(): void {
    const fastify = this.adaptador.httpAdapter.getInstance<FastifyInstance>();

    fastify.addHook('onResponse', (requisicao, resposta, pronto) => {
      this.metricas.observar({
        metodo: requisicao.method,
        rota: requisicao.routeOptions.url ?? ROTA_NAO_ENCONTRADA,
        status: resposta.statusCode,
        duracaoSegundos: resposta.elapsedTime / 1000,
        comandosSql: this.contexto.comandosSqlDe(requisicao),
      });
      pronto();
    });
  }
}
