import { Injectable } from '@nestjs/common';
import {
  type ConsultaDePiapsPort,
  type FiltroDePiaps,
  type PiapComCadeia,
} from '@/modules/ocorrencias/application';
import { PrismaService } from '@/shared/prisma';

@Injectable()
export class ConsultaDePiapsPrisma implements ConsultaDePiapsPort {
  constructor(readonly prisma: PrismaService) {}

  listar(_filtro: FiltroDePiaps): Promise<readonly PiapComCadeia[]> {
    throw new Error('ConsultaDePiapsPrisma ainda nao implementada');
  }
}
