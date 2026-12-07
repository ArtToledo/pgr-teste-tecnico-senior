import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';

export const MIGRACAO_DO_SCHEMA_DO_ENUNCIADO = '0_init';

const RAIZ_DA_API = resolve(__dirname, '..', '..');

export type SaidaDoPrisma = 'inherit' | 'pipe';

export interface EstadoDoBanco {
  readonly schemaDoEnunciadoPresente: boolean;
  readonly schemaDoEnunciadoRegistrado: boolean;
}

export function precisaMarcarSchemaDoEnunciado(estado: EstadoDoBanco): boolean {
  return estado.schemaDoEnunciadoPresente && !estado.schemaDoEnunciadoRegistrado;
}

export async function inspecionarBanco(urlDoBanco: string): Promise<EstadoDoBanco> {
  const cliente = new Client({ connectionString: urlDoBanco });
  await cliente.connect();

  try {
    const { rows } = await cliente.query<{ reuniao: boolean; historico: boolean }>(
      `SELECT to_regclass('public.reuniao') IS NOT NULL AS reuniao,
              to_regclass('public._prisma_migrations') IS NOT NULL AS historico`,
    );
    const { reuniao, historico } = rows[0];

    return {
      schemaDoEnunciadoPresente: reuniao,
      schemaDoEnunciadoRegistrado: historico && (await migracaoRegistrada(cliente)),
    };
  } finally {
    await cliente.end();
  }
}

export async function migrarBanco(
  urlDoBanco: string,
  saida: SaidaDoPrisma = 'inherit',
): Promise<void> {
  if (precisaMarcarSchemaDoEnunciado(await inspecionarBanco(urlDoBanco))) {
    executarPrisma(
      urlDoBanco,
      ['migrate', 'resolve', '--applied', MIGRACAO_DO_SCHEMA_DO_ENUNCIADO],
      saida,
    );
  }

  executarPrisma(urlDoBanco, ['migrate', 'deploy'], saida);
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
