import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/prisma';
import { type ConsultaDoDashboard, type DadosDoDashboard } from '../application';

@Injectable()
export class ConsultaDoDashboardPrisma implements ConsultaDoDashboard {
  constructor(readonly prisma: PrismaService) {}

  carregar(_plantaId: number, _quantidadeDeSnapshots: number): Promise<DadosDoDashboard | null> {
    throw new Error('nao implementado');
  }
}
