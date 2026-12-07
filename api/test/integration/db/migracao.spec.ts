import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { inspecionarBanco, migrarBanco } from '@/scripts/migracao';

const SCHEMA_DO_ENUNCIADO = readFileSync(resolve(__dirname, '../../../../sql/schema.sql'), 'utf8');

function urlComBanco(nome: string): string {
  const url = new URL(process.env.DATABASE_URL ?? '');
  url.pathname = `/${nome}`;
  return url.toString();
}

async function executar<T>(url: string, tarefa: (cliente: Client) => Promise<T>): Promise<T> {
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  try {
    return await tarefa(cliente);
  } finally {
    await cliente.end();
  }
}

async function criarBancoVazio(nome: string): Promise<string> {
  await executar(process.env.DATABASE_URL ?? '', async (cliente) => {
    await cliente.query(`DROP DATABASE IF EXISTS ${nome}`);
    await cliente.query(`CREATE DATABASE ${nome}`);
  });
  return urlComBanco(nome);
}

const migracoesAplicadas = (url: string) =>
  executar(url, async (cliente) => {
    const { rows } = await cliente.query<{ migration_name: string }>(
      'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL ORDER BY migration_name',
    );
    return rows.map((linha) => linha.migration_name);
  });

const indicesCriados = (url: string) =>
  executar(url, async (cliente) => {
    const { rows } = await cliente.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%_idx'",
    );
    return rows.map((linha) => linha.indexname);
  });

describe('migracao do banco', () => {
  it('em banco vazio, cria o schema do enunciado e os indices', async () => {
    const url = await criarBancoVazio('migracao_banco_vazio');

    await migrarBanco(url, 'pipe');

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
    expect(await indicesCriados(url)).toHaveLength(12);
  });

  it('em banco carregado pelo script do enunciado, marca 0_init sem reaplicar e cria so os indices', async () => {
    const url = await criarBancoVazio('migracao_banco_do_enunciado');
    await executar(url, async (cliente) => {
      await cliente.query(SCHEMA_DO_ENUNCIADO);
      await cliente.query("INSERT INTO planta (nome, codigo) VALUES ('Alfa', 'PL-01')");
    });

    expect(await inspecionarBanco(url)).toEqual({
      schemaDoEnunciadoPresente: true,
      schemaDoEnunciadoRegistrado: false,
    });

    await migrarBanco(url, 'pipe');

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
    expect(await indicesCriados(url)).toHaveLength(12);
    await expect(
      executar(url, (cliente) => cliente.query('SELECT codigo FROM planta')),
    ).resolves.toMatchObject({ rows: [{ codigo: 'PL-01' }] });
  });

  it('rodar de novo nao altera nada', async () => {
    const url = urlComBanco('migracao_banco_do_enunciado');

    await migrarBanco(url, 'pipe');

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
  });
});
