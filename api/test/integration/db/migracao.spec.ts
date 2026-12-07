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

const INDICES_DA_MIGRACAO = [
  'comentario_entidade_tipo_entidade_id_criado_em_id_idx',
  'dashboard_snapshot_planta_id_periodo_id_idx',
  'escalonamento_piap_id_id_idx',
  'indicador_valor_planta_id_periodo_id_idx',
  'indicador_valor_reuniao_id_idx',
  'meta_indicador_planta_id_periodo_indicador_id_id_idx',
  'piap_reuniao_id_idx',
  'piap_status_normalizado_id_idx',
  'plano_acao_reuniao_id_idx',
  'reuniao_nivel_id_idx',
  'reuniao_planta_id_id_idx',
];

const indicesCriados = (url: string) =>
  executar(url, async (cliente) => {
    const { rows } = await cliente.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%_idx' ORDER BY indexname",
    );
    return rows.map((linha) => linha.indexname);
  });

const TABELAS_DO_ENUNCIADO = [
  'comentario',
  'dashboard_snapshot',
  'escalonamento',
  'indicador',
  'indicador_valor',
  'meta_indicador',
  'pessoa',
  'piap',
  'pilar',
  'planta',
  'plano_acao',
  'reuniao',
  'reuniao_pilar',
  'reuniao_usuario',
];

const tabelasDoSchema = (url: string) =>
  executar(url, async (cliente) => {
    const { rows } = await cliente.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' ORDER BY tablename",
    );
    return rows.map((linha) => linha.tablename);
  });

describe('migracao do banco', () => {
  it('em banco vazio, cria o schema do enunciado e os indices', async () => {
    const url = await criarBancoVazio('migracao_banco_vazio');

    await migrarBanco(url, 'pipe');

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
    expect(await indicesCriados(url)).toEqual(INDICES_DA_MIGRACAO);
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
    expect(await indicesCriados(url)).toEqual(INDICES_DA_MIGRACAO);
    await expect(
      executar(url, (cliente) => cliente.query('SELECT codigo FROM planta')),
    ).resolves.toMatchObject({ rows: [{ codigo: 'PL-01' }] });
  });

  it('rodar de novo nao altera nada', async () => {
    const url = urlComBanco('migracao_banco_do_enunciado');

    await migrarBanco(url, 'pipe');

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
  });

  it('em banco carregado pela metade, cria as tabelas que faltam antes de marcar 0_init', async () => {
    const url = await criarBancoVazio('migracao_banco_pela_metade');
    await executar(url, async (cliente) => {
      await cliente.query(SCHEMA_DO_ENUNCIADO.split(';').slice(0, 4).join(';'));
      await cliente.query("INSERT INTO planta (nome, codigo) VALUES ('Alfa', 'PL-01')");
    });

    expect(await inspecionarBanco(url)).toEqual({
      schemaDoEnunciadoPresente: true,
      schemaDoEnunciadoRegistrado: false,
    });

    await migrarBanco(url, 'pipe');

    expect(await tabelasDoSchema(url)).toEqual(TABELAS_DO_ENUNCIADO);
    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
    expect(await indicesCriados(url)).toEqual(INDICES_DA_MIGRACAO);
    await expect(
      executar(url, (cliente) => cliente.query('SELECT codigo FROM planta')),
    ).resolves.toMatchObject({ rows: [{ codigo: 'PL-01' }] });
  });

  it('dois migradores ao mesmo tempo no banco do enunciado terminam sem erro', async () => {
    const url = await criarBancoVazio('migracao_concorrente');
    await executar(url, (cliente) => cliente.query(SCHEMA_DO_ENUNCIADO));

    await expect(
      Promise.all([migrarBanco(url, 'pipe'), migrarBanco(url, 'pipe')]),
    ).resolves.toBeDefined();

    expect(await migracoesAplicadas(url)).toEqual(['0_init', '1_indices']);
  });
});
