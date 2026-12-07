import { Module } from '@nestjs/common';
import { CONSULTA_DO_DASHBOARD, ConsultarDashboardDaPlanta } from './application';
import { ConsultaDoDashboardPrisma, DashboardController } from './infrastructure';

@Module({
  controllers: [DashboardController],
  providers: [
    ConsultarDashboardDaPlanta,
    { provide: CONSULTA_DO_DASHBOARD, useClass: ConsultaDoDashboardPrisma },
  ],
})
export class IndicadoresModule {}
