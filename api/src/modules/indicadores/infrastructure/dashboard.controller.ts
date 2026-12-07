import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ConsultarDashboardDaPlantaUseCase,
  type RespostaDoDashboard,
} from '@/modules/indicadores/application';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly consultarDashboard: ConsultarDashboardDaPlantaUseCase) {}

  @Get(':plantaId')
  obter(
    @Param('plantaId') plantaId: string,
    @Query('dias') dias: unknown,
  ): Promise<RespostaDoDashboard> {
    return this.consultarDashboard.execute({ plantaId, dias });
  }
}
