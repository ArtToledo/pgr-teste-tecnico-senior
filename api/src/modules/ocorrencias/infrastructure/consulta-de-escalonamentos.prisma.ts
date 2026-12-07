import { Injectable } from '@nestjs/common';
import {
  type ConsultaDeEscalonamentosPort,
  type FiltroDeEscalonamentos,
  type TrilhaDeEscalonamentos,
} from '@/modules/ocorrencias/application';
import { PrismaService } from '@/shared/prisma';

@Injectable()
export class ConsultaDeEscalonamentosPrisma implements ConsultaDeEscalonamentosPort {
  constructor(readonly prisma: PrismaService) {}

  listar(_filtro: FiltroDeEscalonamentos): Promise<TrilhaDeEscalonamentos> {
    throw new Error('ConsultaDeEscalonamentosPrisma ainda nao implementada');
  }
}
