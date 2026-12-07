# Benchmark: legado × API nova

Medido em 2026-12-07 13:39 UTC.

- Máquina: AMD Ryzen 9 7940HS w/ Radeon 780M Graphics, 16 threads, 31 GiB, Windows_NT 10.0.26300
- VM do Docker (onde rodam Postgres, legado e API): 4 CPUs, 11.7 GiB, Docker 28.1.1
- Cliente: Node v24.12.0 no host, chamando as portas publicadas

Mesmo banco (`pgr-postgres`, massa de `sql/dados`, migrations aplicadas), mesmas requisições nos dois serviços. Para cada rota, concorrência e serviço: 20 requisições de aquecimento descartadas e 200 medidas, distribuídas em rodízio pelos caminhos listados em `ops/benchmark/benchmark.mjs` (plantas, níveis, status e 50 ids de reunião). A latência é medida no cliente; "SQL por req." é o `consultas_sql` que cada serviço devolve na resposta.

## Como reproduzir

```bash
PGR_DB_PORT=55432 docker compose --profile legado up -d --wait
node ops/benchmark/benchmark.mjs
```

Variáveis opcionais: `LEGADO_URL`, `API_URL`, `CONCORRENCIAS` (padrão `1,20`), `AQUECIMENTO` (20), `REQUISICOES` (200), `SAIDA`.

## Resultado

### Concorrência 1

| Rota | Serviço | p50 (ms) | p95 (ms) | p99 (ms) | req/s | SQL por req. (média) | SQL por req. (máx.) | Erros |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| GET /api/reunioes | legado | 420.1 | 540.7 | 611.7 | 2.3 | 61.0 | 61 | 0 |
| GET /api/reunioes | novo | 4.2 | 7.2 | 9.3 | 219.4 | 4.0 | 4 | 0 |
| GET /api/dashboard/:plantaId | legado | 718.8 | 858.3 | 934.7 | 1.4 | 95.2 | 96 | 0 |
| GET /api/dashboard/:plantaId | novo | 3.8 | 6.0 | 8.4 | 244.5 | 5.0 | 5 | 0 |
| GET /api/piaps | legado | 360.0 | 448.8 | 507.8 | 2.7 | 46.5 | 49 | 0 |
| GET /api/piaps | novo | 4.1 | 5.4 | 6.1 | 239.6 | 3.0 | 3 | 0 |
| GET /api/escalonamentos | legado | 158.9 | 240.8 | 287.3 | 6.0 | 21.7 | 29 | 0 |
| GET /api/escalonamentos | novo | 3.8 | 5.5 | 7.2 | 257.9 | 2.8 | 3 | 0 |
| GET /api/reunioes/:id/resumo | legado | 203.9 | 261.6 | 305.3 | 4.8 | 27.3 | 31 | 0 |
| GET /api/reunioes/:id/resumo | novo | 3.9 | 6.4 | 7.6 | 240.5 | 8.0 | 8 | 0 |

### Concorrência 20

| Rota | Serviço | p50 (ms) | p95 (ms) | p99 (ms) | req/s | SQL por req. (média) | SQL por req. (máx.) | Erros |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| GET /api/reunioes | legado | 3266.4 | 4211.9 | 4491.5 | 5.7 | 61.0 | 61 | 0 |
| GET /api/reunioes | novo | 29.3 | 41.7 | 42.6 | 642.6 | 4.0 | 4 | 0 |
| GET /api/dashboard/:plantaId | legado | 4913.5 | 6604.0 | 8678.5 | 3.8 | 95.2 | 96 | 0 |
| GET /api/dashboard/:plantaId | novo | 32.7 | 46.4 | 48.4 | 564.4 | 5.0 | 5 | 0 |
| GET /api/piaps | legado | 2577.0 | 3145.6 | 3411.1 | 7.6 | 46.5 | 49 | 0 |
| GET /api/piaps | novo | 23.4 | 46.0 | 51.1 | 728.6 | 3.0 | 3 | 0 |
| GET /api/escalonamentos | legado | 880.1 | 1292.0 | 1380.9 | 21.1 | 21.7 | 29 | 0 |
| GET /api/escalonamentos | novo | 27.5 | 66.5 | 119.6 | 577.3 | 2.8 | 3 | 0 |
| GET /api/reunioes/:id/resumo | legado | 1249.4 | 1511.4 | 1583.6 | 15.5 | 27.3 | 31 | 0 |
| GET /api/reunioes/:id/resumo | novo | 48.4 | 66.8 | 75.2 | 405.1 | 8.0 | 8 | 0 |

## Comparação

| Concorrência | Rota | p50 legado ÷ novo | p95 legado ÷ novo | req/s novo ÷ legado | SQL por req. |
|---:|---|---:|---:|---:|---|
| 1 | GET /api/reunioes | 99.7× | 75.3× | 95.1× | 61.0 → 4.0 |
| 1 | GET /api/dashboard/:plantaId | 188.1× | 142.7× | 178.6× | 95.2 → 5.0 |
| 1 | GET /api/piaps | 88.4× | 83.2× | 88.1× | 46.5 → 3.0 |
| 1 | GET /api/escalonamentos | 42.2× | 44.0× | 43.0× | 21.7 → 2.8 |
| 1 | GET /api/reunioes/:id/resumo | 52.6× | 40.7× | 49.9× | 27.3 → 8.0 |
| 20 | GET /api/reunioes | 111.6× | 101.0× | 112.3× | 61.0 → 4.0 |
| 20 | GET /api/dashboard/:plantaId | 150.5× | 142.4× | 147.4× | 95.2 → 5.0 |
| 20 | GET /api/piaps | 110.3× | 68.4× | 96.3× | 46.5 → 3.0 |
| 20 | GET /api/escalonamentos | 32.0× | 19.4× | 27.3× | 21.7 → 2.8 |
| 20 | GET /api/reunioes/:id/resumo | 25.8× | 22.6× | 26.1× | 27.3 → 8.0 |
## Leitura

Todas as rotas melhoraram nas duas concorrências, sem erro em nenhum dos dois
serviços. O ganho acompanha a queda de comandos SQL: o legado abre uma conexão
nova por consulta (`Pooling=false`) e faz N+1, então o tempo dele cresce com o
número de consultas; a API emite um número fixo de comandos por rota, pelo pool.

O resumo é a rota que menos ganha em concorrência 20 (26× em req/s, contra
96× a 147× das listas) e a de maior p50 da API (48 ms). Investigado:

- É a rota com mais comandos por requisição na API (8, seis deles em paralelo),
  e a que tinha menos no legado (27), então a razão entre os dois é a menor.
- Sob carga só de resumos com concorrência 20, o Postgres ficou em cerca de
  170% de CPU e a API em cerca de 75% (`docker stats`), na VM de 4 CPUs: o
  gargalo é o banco, não o Node.
- O pool não é o limite: a mesma carga contra duas instâncias extras da API, com
  `DATABASE_POOL_MAX` 10 e 30, deu p50 de 32 a 44 ms nas duas, sem vantagem
  para o pool maior.
- Um dos 8 comandos é evitável: quando a reunião não tem PIAP, o `include` do
  Prisma ainda emite a busca de escalonamentos com `piap_id IN (NULL)`.

Os números de concorrência 20 dependem da VM de 4 CPUs compartilhada por Postgres, legado e API
(o cliente roda no host); servem para comparar os dois serviços na mesma
máquina, não como capacidade absoluta.
