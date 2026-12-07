import { Injectable } from '@nestjs/common';
import {
  type DadosDoResumoDaReuniao,
  type ResumoDaReuniaoPort,
} from '@/modules/reunioes/application';
import { PrismaService } from '@/shared/prisma';

@Injectable()
export class PrismaResumoDaReuniao implements ResumoDaReuniaoPort {
  constructor(private readonly prisma: PrismaService) {}

  buscar(_reuniaoId: number): Promise<DadosDoResumoDaReuniao | null> {
    void this.prisma;
    throw new Error('nao implementado');
  }
}
