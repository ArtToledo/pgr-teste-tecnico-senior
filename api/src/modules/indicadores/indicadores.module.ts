import { Module } from '@nestjs/common';
import { CONSULTA_DO_DASHBOARD, ConsultarDashboardDaPlantaUseCase } from './application';
import { ConsultaDoDashboardPrisma, DashboardController } from './infrastructure';

@Module({
  controllers: [DashboardController],
  providers: [
    ConsultarDashboardDaPlantaUseCase,
    { provide: CONSULTA_DO_DASHBOARD, useClass: ConsultaDoDashboardPrisma },
  ],
})
export class IndicadoresModule {}
