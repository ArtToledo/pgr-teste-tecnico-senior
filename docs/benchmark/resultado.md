# Benchmark: legado × API nova

Medido em 2026-12-07 15:04 UTC.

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
| GET /api/reunioes | legado | 398.1 | 433.3 | 446.8 | 2.5 | 61.0 | 61 | 0 |
| GET /api/reunioes | novo | 3.3 | 4.9 | 7.0 | 283.8 | 4.0 | 4 | 0 |
| GET /api/dashboard/:plantaId | legado | 627.0 | 703.8 | 799.3 | 1.6 | 95.2 | 96 | 0 |
| GET /api/dashboard/:plantaId | novo | 3.2 | 5.0 | 8.0 | 286.4 | 5.0 | 5 | 0 |
| GET /api/piaps | legado | 330.4 | 372.3 | 392.7 | 3.0 | 46.5 | 49 | 0 |
| GET /api/piaps | novo | 3.5 | 5.7 | 7.6 | 267.4 | 3.0 | 3 | 0 |
| GET /api/escalonamentos | legado | 140.1 | 202.0 | 212.4 | 6.8 | 21.7 | 29 | 0 |
| GET /api/escalonamentos | novo | 2.8 | 4.3 | 5.1 | 347.2 | 2.8 | 3 | 0 |
| GET /api/reunioes/:id/resumo | legado | 179.6 | 201.9 | 228.2 | 5.5 | 27.3 | 31 | 0 |
| GET /api/reunioes/:id/resumo | novo | 3.6 | 5.1 | 6.4 | 260.5 | 7.4 | 8 | 0 |

### Concorrência 20

| Rota | Serviço | p50 (ms) | p95 (ms) | p99 (ms) | req/s | SQL por req. (média) | SQL por req. (máx.) | Erros |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| GET /api/reunioes | legado | 2856.7 | 4190.0 | 4393.1 | 6.3 | 61.0 | 61 | 0 |
| GET /api/reunioes | novo | 45.3 | 69.3 | 73.1 | 418.6 | 4.0 | 4 | 0 |
| GET /api/dashboard/:plantaId | legado | 4997.7 | 6891.7 | 8671.7 | 3.8 | 95.2 | 96 | 0 |
| GET /api/dashboard/:plantaId | novo | 33.2 | 45.0 | 54.3 | 565.3 | 5.0 | 5 | 0 |
| GET /api/piaps | legado | 2483.4 | 2808.7 | 2872.5 | 8.0 | 46.5 | 49 | 0 |
| GET /api/piaps | novo | 35.9 | 48.8 | 52.1 | 522.1 | 3.0 | 3 | 0 |
| GET /api/escalonamentos | legado | 1094.9 | 1943.9 | 2247.8 | 16.9 | 21.7 | 29 | 0 |
| GET /api/escalonamentos | novo | 21.0 | 33.0 | 36.2 | 903.4 | 2.8 | 3 | 0 |
| GET /api/reunioes/:id/resumo | legado | 1243.6 | 1485.7 | 1576.2 | 15.7 | 27.3 | 31 | 0 |
| GET /api/reunioes/:id/resumo | novo | 42.2 | 61.1 | 67.8 | 434.5 | 7.4 | 8 | 0 |

## Comparação

| Concorrência | Rota | p50 legado ÷ novo | p95 legado ÷ novo | req/s novo ÷ legado | SQL por req. |
|---:|---|---:|---:|---:|---|
| 1 | GET /api/reunioes | 119.5× | 88.8× | 114.0× | 61.0 → 4.0 |
| 1 | GET /api/dashboard/:plantaId | 194.2× | 142.0× | 183.0× | 95.2 → 5.0 |
| 1 | GET /api/piaps | 93.3× | 65.3× | 88.8× | 46.5 → 3.0 |
| 1 | GET /api/escalonamentos | 50.1× | 47.0× | 51.4× | 21.7 → 2.8 |
| 1 | GET /api/reunioes/:id/resumo | 49.3× | 39.4× | 47.2× | 27.3 → 7.4 |
| 20 | GET /api/reunioes | 63.1× | 60.4× | 66.3× | 61.0 → 4.0 |
| 20 | GET /api/dashboard/:plantaId | 150.4× | 153.1× | 148.2× | 95.2 → 5.0 |
| 20 | GET /api/piaps | 69.2× | 57.5× | 65.5× | 46.5 → 3.0 |
| 20 | GET /api/escalonamentos | 52.2× | 58.9× | 53.4× | 21.7 → 2.8 |
| 20 | GET /api/reunioes/:id/resumo | 29.5× | 24.3× | 27.6× | 27.3 → 7.4 |
## Leitura

Todas as rotas melhoraram nas duas concorrências, sem erro em nenhum dos dois
serviços. O ganho acompanha a queda de comandos SQL: o legado abre uma conexão
nova por consulta (`Pooling=false`) e faz N+1, então o tempo dele cresce com o
número de consultas; a API emite um número fixo de comandos por rota, pelo pool.

O resumo é a rota que menos ganha em concorrência 20 (27,6× em req/s, contra
53,4× a 148,2× das listas). Investigado:

- É a rota com mais comandos por requisição na API (7,4 em média: 8 quando a
  reunião tem PIAP e 7 quando não tem, com seis blocos em paralelo) e uma das
  que tinham menos no legado (27,3), então a razão entre os dois é a menor.
- Sob carga só de resumos com concorrência 20, o Postgres ficou em cerca de
  170% de CPU e a API em cerca de 75% (`docker stats`), na VM de 4 CPUs: o
  gargalo é o banco, não o Node. Medido na execução anterior, com 8 comandos
  por resumo.
- O pool não é o limite: na execução anterior, a mesma carga contra duas
  instâncias extras da API, com `DATABASE_POOL_MAX` 10 e 30, deu p50 de 32 a
  44 ms nas duas, sem vantagem para o pool maior.
- Desde a execução anterior, o resumo deixou de buscar escalonamentos quando a
  reunião não tem PIAP; 20 dos 50 ids medidos têm PIAP, daí a média de 7,4. O
  p50 em concorrência 20 foi de 48,4 para 42,2 ms; a diferença está dentro do
  que muda entre execuções nesta VM, então não é atribuída só a isso.

Os números de concorrência 20 dependem da VM de 4 CPUs compartilhada por
Postgres, legado e API (o cliente roda no host); servem para comparar os dois
serviços na mesma máquina, não como capacidade absoluta.

## Limitações de método

- **Ordem fixa.** Para cada rota e concorrência, o legado é medido antes da
  API, sempre. Não há alternância nem repetição da execução inteira; efeitos de
  cache do Postgres aquecido pelo legado favorecem a API na mesma rota.
- **Aquecimento curto.** São 20 requisições descartadas por rota e serviço,
  suficientes para o JIT e o pool, não para estabilizar o cache do banco.
- **p99 com 200 amostras.** O p99 é o segundo maior valor de cada série: um
  único soluço da VM o move. O p50 e o p95 são as medidas que sustentam as
  conclusões.
- **Experimento de pool manual.** A comparação de `DATABASE_POOL_MAX` 10 e 30 e
  a leitura de CPU por `docker stats` foram feitas à mão, com duas instâncias
  extras da API; não estão no script e não se reproduzem com um comando.
- **Uma execução.** Os números são de uma execução por versão do código, sem
  intervalo de confiança.
