import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';

export function criarAdaptadorHttp(): FastifyAdapter {
  return new FastifyAdapter({
    logger: false,
    exposeHeadRoutes: false,
    routerOptions: { ignoreTrailingSlash: true },
  });
}

export async function criarApp(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, criarAdaptadorHttp(), {
    bufferLogs: true,
  });

  app.enableShutdownHooks();

  return app;
}
