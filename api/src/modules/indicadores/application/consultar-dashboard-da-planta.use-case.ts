import { Inject, Injectable } from '@nestjs/common';
import { MEDIDOR_DA_REQUISICAO, type MedidorDaRequisicao } from '@/shared/application';
import { CONSULTA_DO_DASHBOARD, type ConsultaDoDashboard } from './consulta-do-dashboard.port';
import { type DashboardDaPlanta } from './dashboard-da-planta';

export interface PedidoDeDashboard {
  readonly plantaId: unknown;
  readonly dias?: unknown;
}

@Injectable()
export class ConsultarDashboardDaPlanta {
  constructor(
    @Inject(CONSULTA_DO_DASHBOARD) readonly consulta: ConsultaDoDashboard,
    @Inject(MEDIDOR_DA_REQUISICAO) readonly medidor: MedidorDaRequisicao,
  ) {}

  execute(_pedido: PedidoDeDashboard): Promise<DashboardDaPlanta> {
    throw new Error('nao implementado');
  }
}
