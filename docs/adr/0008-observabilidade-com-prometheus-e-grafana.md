# 8. Observabilidade com Prometheus e Grafana, incluindo SQL por requisição

Status: aceita

## Contexto

O problema do legado é de desempenho, e a medida que melhor o explica é o
número de comandos SQL por requisição. Ela já está em cada resposta
(`consultas_sql`), mas uma resposta é um ponto: não mostra distribuição, não
mostra a rota que regrediu depois de um deploy e não chega a um alerta.

O legado guarda contadores em dicionários estáticos em memória
(`Program.cs:21-32`: `TotalConsultasAcumuladas`, `AcessosPorRota`, entre
outros), que somem a cada reinício; só o total de consultas e o horário da
última requisição chegam a ser vistos, pelo `/health`.

## Decisão

**`GET /metrics` no formato do Prometheus, com dois histogramas** num registro
próprio da aplicação, mais as métricas padrão do processo Node:

| Métrica | Rótulos | Faixas |
|---|---|---|
| `http_request_duration_seconds` | `method`, `route`, `status` | 1 ms a 2,5 s |
| `http_request_sql_commands` | `route`, `status` | 0 a 150 comandos |

As faixas de comandos vão até 150, acima do máximo que o legado emite (96 no
dashboard); a API fica entre 1 e 8, e até 10 há uma faixa por inteiro, para que
o painel de máximo distinga, por exemplo, o resumo sem PIAP (7) do com PIAP (8).

**O rótulo `route` é o padrão registrado no Fastify** (`/api/reunioes/:id/resumo`),
nunca o caminho com o id, e caminho inexistente vira `nao_encontrada`. A
cardinalidade não cresce com o tráfego.

**A coleta é um hook `onResponse` do Fastify registrado pelo próprio módulo de
métricas**, não pelo bootstrap. Ele lê a duração do Fastify e os comandos SQL do
mesmo contexto de requisição que alimenta `consultas_sql`
([ADR 4](0004-numero-fixo-de-comandos-sql-por-rota.md)). Assim vale igual no
`main` e no app dos testes e2e, que cobrem `/metrics`.

**O Compose sobe Prometheus (coleta a cada 5 s) e Grafana com o dashboard
provisionado por arquivo**, aberto como página inicial e com acesso anônimo de
leitura. Seis painéis: p50 e p95 por rota, requisições e erros por segundo por
rota e status, e comandos SQL por requisição (média e maior faixa observada na
janela, `histogram_quantile(1, ...)` sobre `rate(..._bucket[$__rate_interval])`;
sem o `rate`, o painel mostraria o máximo desde que a API subiu, e uma
regressão corrigida ficaria no gráfico para sempre).

A biblioteca é `@prometheus-io/client`, o nome atual do `prom-client` depois
que o projeto passou para a organização do Prometheus, com a mesma API.

## Consequências

- O painel de SQL por requisição mostra a mesma coisa que o benchmark, em
  produção e de forma contínua: uma regressão para N+1 aparece como um degrau
  no gráfico da rota.
- `tempo_ms` na resposta e a duração no histograma medem coisas diferentes:
  o primeiro vai do interceptor até a leitura do medidor no caso de uso, como no
  legado; o segundo é a requisição inteira vista pelo Fastify.
- O CI confere que `/metrics` expõe `http_request_sql_commands` com a stack de
  pé.
- **Escopo de ambiente local.** `/metrics` responde sem autenticação na mesma
  porta da API, e o Grafana tem acesso anônimo de leitura e admin com senha
  `admin` (trocável por `PGR_GRAFANA_ADMIN_PASSWORD`). É o que o Compose de
  avaliação precisa; fora dele, `/metrics` ficaria numa porta ou rede só do
  Prometheus e o Grafana atrás do login da empresa. A API não tem autenticação
  nenhuma ([`DECISOES.md`](../../DECISOES.md#6-deixado-de-fora-e-por-quê)), então
  proteger só `/metrics` não mudaria a exposição.
- Não há alerta configurado. Com os dois histogramas, o primeiro seria p95 de
  latência e média de comandos SQL por rota acima do teto do teste de
  integração.

## Alternativas descartadas

**OpenTelemetry com traces.** Daria a árvore de cada requisição com um span por
consulta, que é a visão ideal para investigar uma requisição lenta. Exige um
coletor e um backend de traces a mais no Compose; para cinco rotas de leitura
com número fixo de consultas, o histograma responde à pergunta que importa.

**Expor contadores no `/health`, como o legado.** Mistura verificação de vida
com telemetria, e um contador acumulado sem rótulo não diz qual rota piorou.
O `/health` ficou enxuto ([`DECISOES.md`](../../DECISOES.md#4-correções-de-comportamento-declaradas)).

**Log de cada consulta.** Útil em depuração, caro em volume, e não agrega por
rota sem uma ferramenta de busca por cima.
