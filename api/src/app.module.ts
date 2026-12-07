import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppConfigModule } from '@/config';
import { IndicadoresModule } from '@/modules/indicadores/indicadores.module';
import { OcorrenciasModule } from '@/modules/ocorrencias/ocorrencias.module';
import { ReunioesModule } from '@/modules/reunioes/reunioes.module';
import { AllExceptionsFilter } from '@/shared/exceptions';
import { HealthModule } from '@/shared/health';
import { HttpModule } from '@/shared/http';
import { MetricsModule } from '@/shared/metrics';
import { PrismaModule } from '@/shared/prisma';

@Module({
  imports: [
    AppConfigModule,
    HttpModule,
    PrismaModule,
    HealthModule,
    MetricsModule,
    ReunioesModule,
    IndicadoresModule,
    OcorrenciasModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
