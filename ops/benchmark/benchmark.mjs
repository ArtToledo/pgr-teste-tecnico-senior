import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const ALVOS = [
  { nome: 'legado', url: process.env.LEGADO_URL ?? 'http://localhost:3300' },
  { nome: 'novo', url: process.env.API_URL ?? 'http://localhost:3000' },
];
const CONCORRENCIAS = (process.env.CONCORRENCIAS ?? '1,20').split(',').map(Number);
const AQUECIMENTO = Number(process.env.AQUECIMENTO ?? 20);
const REQUISICOES = Number(process.env.REQUISICOES ?? 200);
const SAIDA =
  process.env.SAIDA ?? fileURLToPath(new URL('../../docs/benchmark/resultado.md', import.meta.url));

const PLANTAS = Array.from({ length: 12 }, (_, indice) => indice + 1);
const NIVEIS = ['N1', 'N2', 'N3', 'N4', 'N5'];

const ROTAS = [
  {
    rota: 'GET /api/reunioes',
    caminhos: [
      '/api/reunioes',
      ...PLANTAS.map((planta) => `/api/reunioes?plantaId=${planta}`),
      ...NIVEIS.map((nivel) => `/api/reunioes?nivel=${nivel}`),
    ],
  },
  {
    rota: 'GET /api/dashboard/:plantaId',
    caminhos: PLANTAS.map((planta) => `/api/dashboard/${planta}`),
  },
  {
    rota: 'GET /api/piaps',
    caminhos: [
      '/api/piaps',
      '/api/piaps?top3=true',
      ...['ABERTO', 'EM_ANALISE', 'EM_TRATATIVA', 'CONCLUIDO'].map(
        (status) => `/api/piaps?status=${status}`,
      ),
    ],
  },
  {
    rota: 'GET /api/escalonamentos',
    caminhos: [
      '/api/escalonamentos',
      ...NIVEIS.slice(0, 4).map((nivel) => `/api/escalonamentos?nivelOrigem=${nivel}`),
      ...NIVEIS.slice(1).map((nivel) => `/api/escalonamentos?nivelDestino=${nivel}`),
    ],
  },
  {
    rota: 'GET /api/reunioes/:id/resumo',
    caminhos: Array.from({ length: 50 }, (_, indice) => `/api/reunioes/${1 + indice * 397}/resumo`),
  },
];

async function requisitar(base, caminho) {
  const inicio = performance.now();
  const resposta = await fetch(`${base}${caminho}`);
  const corpo = await resposta.json();
  return { ms: performance.now() - inicio, ok: resposta.ok, sql: corpo.consultas_sql };
}

async function rodar(base, caminhos, total, concorrencia) {
  const amostras = [];
  let proxima = 0;
  const inicio = performance.now();

  const trabalhador = async () => {
    while (proxima < total) {
      const indice = proxima++;
      amostras.push(await requisitar(base, caminhos[indice % caminhos.length]));
    }
  };

  await Promise.all(Array.from({ length: concorrencia }, trabalhador));

  return { amostras, segundos: (performance.now() - inicio) / 1000 };
}

function percentil(ordenadas, p) {
  return ordenadas[Math.min(ordenadas.length - 1, Math.ceil((p / 100) * ordenadas.length) - 1)];
}

function resumir({ amostras, segundos }) {
  const tempos = amostras.map((amostra) => amostra.ms).sort((a, b) => a - b);
  const sql = amostras.map((amostra) => amostra.sql).filter((valor) => typeof valor === 'number');
  return {
    p50: percentil(tempos, 50),
    p95: percentil(tempos, 95),
    p99: percentil(tempos, 99),
    rps: amostras.length / segundos,
    sqlMedio: sql.reduce((soma, valor) => soma + valor, 0) / sql.length,
    sqlMaximo: Math.max(...sql),
    erros: amostras.filter((amostra) => !amostra.ok).length,
  };
}

function hardware() {
  const [cpus, memoria, versao] = execFileSync(
    'docker',
    ['info', '--format', '{{.NCPU}} {{.MemTotal}} {{.ServerVersion}}'],
    { encoding: 'utf8' },
  )
    .trim()
    .split(' ');
  return [
    `- Máquina: ${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, ${Math.round(os.totalmem() / 1024 ** 3)} GiB, ${os.type()} ${os.release()}`,
    `- VM do Docker (onde rodam Postgres, legado e API): ${cpus} CPUs, ${(Number(memoria) / 1024 ** 3).toFixed(1)} GiB, Docker ${versao}`,
    `- Cliente: Node ${process.version} no host, chamando as portas publicadas`,
  ].join('\n');
}

const ms = (valor) => valor.toFixed(1);

async function principal() {
  const resultados = [];

  for (const concorrencia of CONCORRENCIAS) {
    for (const { rota, caminhos } of ROTAS) {
      for (const alvo of ALVOS) {
        await rodar(alvo.url, caminhos, AQUECIMENTO, concorrencia);
        const resumo = resumir(await rodar(alvo.url, caminhos, REQUISICOES, concorrencia));
        resultados.push({ concorrencia, rota, alvo: alvo.nome, ...resumo });
        process.stdout.write(
          `c=${concorrencia} ${rota} ${alvo.nome}: p50 ${ms(resumo.p50)} ms, ${resumo.rps.toFixed(1)} req/s, ${resumo.sqlMedio.toFixed(1)} SQL/req\n`,
        );
      }
    }
  }

  const tabelas = CONCORRENCIAS.map((concorrencia) => {
    const linhas = resultados
      .filter((resultado) => resultado.concorrencia === concorrencia)
      .map(
        (r) =>
          `| ${r.rota} | ${r.alvo} | ${ms(r.p50)} | ${ms(r.p95)} | ${ms(r.p99)} | ${r.rps.toFixed(1)} | ${r.sqlMedio.toFixed(1)} | ${r.sqlMaximo} | ${r.erros} |`,
      );
    return [
      `### Concorrência ${concorrencia}`,
      '',
      '| Rota | Serviço | p50 (ms) | p95 (ms) | p99 (ms) | req/s | SQL por req. (média) | SQL por req. (máx.) | Erros |',
      '|---|---|---:|---:|---:|---:|---:|---:|---:|',
      ...linhas,
    ].join('\n');
  });

  const comparacao = CONCORRENCIAS.flatMap((concorrencia) =>
    ROTAS.map(({ rota }) => {
      const [legado, novo] = ['legado', 'novo'].map((nome) =>
        resultados.find(
          (r) => r.concorrencia === concorrencia && r.rota === rota && r.alvo === nome,
        ),
      );
      return `| ${concorrencia} | ${rota} | ${(legado.p50 / novo.p50).toFixed(1)}× | ${(legado.p95 / novo.p95).toFixed(1)}× | ${(novo.rps / legado.rps).toFixed(1)}× | ${legado.sqlMedio.toFixed(1)} → ${novo.sqlMedio.toFixed(1)} |`;
    }),
  );

  const documento = [
    '# Benchmark: legado × API nova',
    '',
    `Medido em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.`,
    '',
    hardware(),
    '',
    `Mesmo banco (\`pgr-postgres\`, massa de \`sql/dados\`, migrations aplicadas), mesmas requisições nos dois serviços. Para cada rota, concorrência e serviço: ${AQUECIMENTO} requisições de aquecimento descartadas e ${REQUISICOES} medidas, distribuídas em rodízio pelos caminhos listados em \`ops/benchmark/benchmark.mjs\` (plantas, níveis, status e 50 ids de reunião). A latência é medida no cliente; "SQL por req." é o \`consultas_sql\` que cada serviço devolve na resposta.`,
    '',
    '## Como reproduzir',
    '',
    '```bash',
    'PGR_DB_PORT=55432 docker compose --profile legado up -d --wait',
    'node ops/benchmark/benchmark.mjs',
    '```',
    '',
    'Variáveis opcionais: `LEGADO_URL`, `API_URL`, `CONCORRENCIAS` (padrão `1,20`), `AQUECIMENTO` (20), `REQUISICOES` (200), `SAIDA`.',
    '',
    '## Resultado',
    '',
    tabelas.join('\n\n'),
    '',
    '## Comparação',
    '',
    '| Concorrência | Rota | p50 legado ÷ novo | p95 legado ÷ novo | req/s novo ÷ legado | SQL por req. |',
    '|---:|---|---:|---:|---:|---|',
    ...comparacao,
    '',
  ].join('\n');

  writeFileSync(SAIDA, documento);
  process.stdout.write(`\nResultado gravado em ${SAIDA}\n`);
}

await principal();
