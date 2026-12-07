import { Test } from '@nestjs/testing';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
import { type InjectOptions, type LightMyRequestResponse } from 'fastify';
import { AppModule } from '@/app.module';
import { criarAdaptadorHttp } from '@/bootstrap';
import { AppConfigService, type Configuracao } from '@/config';
import { PrismaService } from '@/shared/prisma';
import { configuracaoDeTeste } from '../../integration/support/banco';

export interface AppDeTeste {
  readonly app: NestFastifyApplication;
  readonly prisma: PrismaService;
  requisitar(opcoes: InjectOptions | string): Promise<LightMyRequestResponse>;
}

export interface OpcoesDoAppDeTeste {
  readonly configuracao?: Partial<Configuracao>;
  readonly controladores?: NonNullable<
    Parameters<typeof Test.createTestingModule>[0]['controllers']
  >;
}

export async function iniciarApp(opcoes: OpcoesDoAppDeTeste = {}): Promise<AppDeTeste> {
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
    controllers: opcoes.controladores ?? [],
  })
    .overrideProvider(AppConfigService)
    .useValue(configuracaoDeTeste(opcoes.configuracao))
    .compile();

  const app = modulo.createNestApplication<NestFastifyApplication>(criarAdaptadorHttp(), {
    logger: false,
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  return {
    app,
    prisma: app.get(PrismaService),
    requisitar: (requisicao) => app.inject(requisicao),
  };
}
