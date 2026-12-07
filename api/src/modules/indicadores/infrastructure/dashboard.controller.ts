import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  apresentarDashboard,
  ConsultarDashboardDaPlanta,
  type RespostaDoDashboard,
} from '../application';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly consultarDashboard: ConsultarDashboardDaPlanta) {}

  @Get(':plantaId')
  async obter(
    @Param('plantaId') plantaId: string,
    @Query('dias') dias: unknown,
  ): Promise<RespostaDoDashboard> {
    return apresentarDashboard(await this.consultarDashboard.execute({ plantaId, dias }));
  }
}
