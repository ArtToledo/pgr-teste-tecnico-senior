import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from 'pg';

export const MIGRACAO_DO_SCHEMA_DO_ENUNCIADO = '0_init';

const RAIZ_DA_API = resolve(__dirname, '..', '..');

const TRAVA_DO_BASELINE = 20261130;

export type SaidaDoPrisma = 'inherit' | 'pipe';

export interface EstadoDoBanco {
  readonly schemaDoEnunciadoPresente: boolean;
  readonly schemaDoEnunciadoRegistrado: boolean;
}

export function precisaMarcarSchemaDoEnunciado(estado: EstadoDoBanco): boolean {
  return estado.schemaDoEnunciadoPresente && !estado.schemaDoEnunciadoRegistrado;
}

function tabelasDoSchemaDoEnunciado(sql: string): string[] {
  return [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/gi)].map((casamento) => casamento[1]);
}

export async function inspecionarBanco(urlDoBanco: string): Promise<EstadoDoBanco> {
  return comCliente(urlDoBanco, (cliente) => lerEstado(cliente, lerSchemaDoEnunciado()));
}

export async function migrarBanco(
  urlDoBanco: string,
  saida: SaidaDoPrisma = 'inherit',
): Promise<void> {
  await comCliente(urlDoBanco, async (cliente) => {
    await cliente.query('SELECT pg_advisory_lock($1)', [TRAVA_DO_BASELINE]);
    try {
      const schemaDoEnunciado = lerSchemaDoEnunciado();

      if (precisaMarcarSchemaDoEnunciado(await lerEstado(cliente, schemaDoEnunciado))) {
        await cliente.query(schemaDoEnunciado);
        executarPrisma(
          urlDoBanco,
          ['migrate', 'resolve', '--applied', MIGRACAO_DO_SCHEMA_DO_ENUNCIADO],
          saida,
        );
      }

      executarPrisma(urlDoBanco, ['migrate', 'deploy'], saida);
    } finally {
      await cliente.query('SELECT pg_advisory_unlock($1)', [TRAVA_DO_BASELINE]);
    }
  });
}

function lerSchemaDoEnunciado(): string {
  return readFileSync(
    resolve(RAIZ_DA_API, 'prisma', 'migrations', MIGRACAO_DO_SCHEMA_DO_ENUNCIADO, 'migration.sql'),
    'utf8',
  );
}

async function comCliente<T>(
  urlDoBanco: string,
  tarefa: (cliente: Client) => Promise<T>,
): Promise<T> {
  const cliente = new Client({ connectionString: urlDoBanco });
  await cliente.connect();

  try {
    return await tarefa(cliente);
  } finally {
    await cliente.end();
  }
}

async function lerEstado(cliente: Client, schemaDoEnunciado: string): Promise<EstadoDoBanco> {
  const { rows } = await cliente.query<{ presentes: number; historico: boolean }>(
    `SELECT (SELECT count(*)::int FROM unnest($1::text[]) AS tabela
              WHERE to_regclass('public.' || tabela) IS NOT NULL) AS presentes,
            to_regclass('public._prisma_migrations') IS NOT NULL AS historico`,
    [tabelasDoSchemaDoEnunciado(schemaDoEnunciado)],
  );
  const { presentes, historico } = rows[0];

  return {
    schemaDoEnunciadoPresente: presentes > 0,
    schemaDoEnunciadoRegistrado: historico && (await migracaoRegistrada(cliente)),
  };
}

async function migracaoRegistrada(cliente: Client): Promise<boolean> {
  const { rowCount } = await cliente.query(
    'SELECT 1 FROM _prisma_migrations WHERE migration_name = $1 AND finished_at IS NOT NULL',
    [MIGRACAO_DO_SCHEMA_DO_ENUNCIADO],
  );

  return (rowCount ?? 0) > 0;
}

function executarPrisma(urlDoBanco: string, argumentos: string[], saida: SaidaDoPrisma): void {
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), ...argumentos], {
    cwd: RAIZ_DA_API,
    env: { ...process.env, DATABASE_URL: urlDoBanco, PRISMA_HIDE_UPDATE_MESSAGE: '1' },
    stdio: saida,
  });
}
