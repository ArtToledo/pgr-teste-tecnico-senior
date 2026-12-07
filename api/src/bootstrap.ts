import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { responderUrlInvalida } from '@/shared/exceptions';

export function criarAdaptadorHttp(): FastifyAdapter {
  return new FastifyAdapter({
    logger: false,
    exposeHeadRoutes: false,
    routerOptions: { ignoreTrailingSlash: true },
    frameworkErrors: responderUrlInvalida,
  });
}

export async function criarApp(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, criarAdaptadorHttp(), {
    bufferLogs: true,
  });

  app.enableShutdownHooks();

  return app;
}
