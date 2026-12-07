import { Module } from '@nestjs/common';
import { ColetorDeMetricasHttp } from './coletor-de-metricas-http';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

@Module({
  controllers: [MetricsController],
  providers: [MetricsService, ColetorDeMetricasHttp],
})
export class MetricsModule {}
