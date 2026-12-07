import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { migrarBanco } from '@/scripts/migracao';

declare global {
  var __POSTGRES__: StartedPostgreSqlContainer | undefined;
}

export default async function globalSetup(): Promise<void> {
  if (globalThis.__POSTGRES__) {
    return;
  }

  const postgres = await new PostgreSqlContainer('postgres:16.16-alpine3.24')
    .withDatabase('pgr_teste')
    .withUsername('pgr_dev')
    .withPassword('pgr_dev_password')
    .start();

  const urlDoBanco = postgres.getConnectionUri();
  await migrarBanco(urlDoBanco, 'pipe');

  process.env.DATABASE_URL = urlDoBanco;
  process.env.NODE_ENV = 'test';
  globalThis.__POSTGRES__ = postgres;
}
