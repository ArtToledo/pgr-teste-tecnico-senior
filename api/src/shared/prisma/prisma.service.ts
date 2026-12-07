import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppConfigService } from '@/config';
import { PrismaClient } from '@/generated/prisma/client';
import { ContextoDaRequisicao } from '@/shared/http';
import { PoolQueContaComandos } from './pool-que-conta-comandos';

const TEMPO_MAXIMO_PARA_CONECTAR_MS = 5_000;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly pool: PoolQueContaComandos;

  constructor(config: AppConfigService, contexto: ContextoDaRequisicao) {
    const pool = new PoolQueContaComandos(
      {
        connectionString: config.urlDoBanco,
        max: config.maximoDeConexoes,
        connectionTimeoutMillis: TEMPO_MAXIMO_PARA_CONECTAR_MS,
      },
      () => contexto.registrarComandoSql(),
    );

    super({ adapter: new PrismaPg(pool) });
    this.pool = pool;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    await this.pool.end();
  }
}
