import { Controller, Get, Res } from '@nestjs/common';
import { type FastifyReply } from 'fastify';
import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricas: MetricsService) {}

  @Get()
  exportar(@Res({ passthrough: true }) resposta: FastifyReply): Promise<string> {
    void resposta.header('content-type', this.metricas.tipoDeConteudo);
    return this.metricas.exportar();
  }
}
