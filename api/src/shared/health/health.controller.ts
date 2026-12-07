import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { type FastifyReply } from 'fastify';
import { PrismaService } from '@/shared/prisma';

export const NOME_DO_SERVICO = 'cr-digital';

export interface EstadoDaSaude {
  readonly status: 'ok' | 'erro';
  readonly servico: string;
  readonly banco: 'postgres' | 'offline';
}

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async verificar(@Res({ passthrough: true }) resposta: FastifyReply): Promise<EstadoDaSaude> {
    if (await this.bancoResponde()) {
      return { status: 'ok', servico: NOME_DO_SERVICO, banco: 'postgres' };
    }

    void resposta.status(HttpStatus.INTERNAL_SERVER_ERROR);
    return { status: 'erro', servico: NOME_DO_SERVICO, banco: 'offline' };
  }

  private async bancoResponde(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
