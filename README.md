# CR Digital — modernização da API de leitura

Substituição do serviço legado em `legado/` (.NET 8, `HttpListener` e Npgsql)
por uma API de leitura em NestJS 12 + Fastify + Prisma 7, com front em React,
no mesmo banco PostgreSQL 16 e com o mesmo contrato JSON. O enunciado original
está em [`docs/enunciado.md`](docs/enunciado.md).

O que muda para quem consome: as cinco rotas devolvem os mesmos campos, na
mesma ordem, com campos novos só depois deles. O que muda por dentro: cada rota
emite um número fixo de comandos SQL, que não cresce com os dados (de 1, numa
lista vazia, a 8, no resumo com PIAP; contra médias de 21,7 a 95,2 no legado), e o p50 caiu de 49× a 194× em concorrência 1
([medição](docs/benchmark/resultado.md)).

As decisões estão resumidas em [`DECISOES.md`](DECISOES.md) e detalhadas em
[`docs/adr/`](docs/adr). O código não as comenta.

## As telas

O front é o módulo CR Digital da Cadência, uma marca fictícia de gestão de
rotina industrial. A interface é grafite sobre papel, e a cor fica para o
estado: verde, amarelo e vermelho só onde a API manda um semáforo ou um
desvio ([ADR 12](docs/adr/0012-identidade-visual-e-sistema-de-design.md)).
A marca está em [`docs/marca/`](docs/marca).

| | |
|---|---|
| ![Livro de turno com as reuniões em linhas, só os desvios sinalizados e a paginação anterior e próxima](docs/telas/reunioes.png) | ![Ata da reunião com ficha, faixa de tempo por pilar e lista de chamada](docs/telas/ata-da-reuniao.png) |
| **Reuniões**: livro de turno; o que estourou o tempo ou deixou plano vermelho salta da lista. | **Ata**: ficha da reunião, tempo por pilar proporcional, chamada, indicadores, planos e PIAPS. |
| ![Painel da planta no tema escuro, com a faixa de andon crítica e quatro mostradores](docs/telas/painel-da-planta-escuro.png) | ![PIAPS com Problema, Impacto e Ação imediata em colunas](docs/telas/piaps.png) |
| **Painel da planta** (tema escuro): andon da saúde operacional e os quatro KPIs com a série da janela. | **PIAPS**: o método na tela, com a folha de verificação de Top 3, Go & See e Suporte. |
| ![Escalonamentos desenhados na escada N1 a N5](docs/telas/escalonamentos.png) | |
| **Escalonamentos**: cada subida na escada N1 a N5, com o tipo de movimento e o PIAP de origem. | |

---

## Arquitetura

```
navegador ─► web (nginx :8080) ─/api/─► api (NestJS + Fastify :3000) ─pool pg─► pgr-postgres
                                         ▲
            Prometheus (:9090) ─/metrics─┘      Grafana (:3001) ─► Prometheus

serviços de uma execução, antes da API:
  migrator   baseline do schema do enunciado + índices             ─► pgr-postgres
  carga      CSVs de sql/dados, só se as tabelas estiverem vazias  ─► pgr-postgres

perfil opcional:
  legado     .NET 8 na :3300, no mesmo banco, para paridade e benchmark ─► pgr-postgres
```

Dentro da API, cada módulo (`reunioes`, `indicadores`, `ocorrencias`) tem três
camadas, e a dependência aponta para dentro:

```
infrastructure/  controller, adaptador Prisma ──► application/  caso de uso, porta, presenter ──► domain/  regras puras
```

A fronteira é verificada pelo ESLint (`no-restricted-imports`), não só
combinada ([ADR 1](docs/adr/0001-nestjs-fastify-e-camadas-verificadas-pelo-lint.md)).

---

## Requisitos

- Docker com Compose v2.
- Node.js 24.15 ou superior (o `engines` da API e do front), para os testes, o
  benchmark e a API ou o front fora do container. O `docker compose up` sozinho
  não precisa de Node na máquina; os scripts de carga do enunciado precisam,
  porque geram os CSVs com `scripts/gerar-dados.js`.

---

## Subindo do zero

```bash
docker compose up -d --wait
```

Sobe, nesta ordem: Postgres, `migrator` (aplica as migrations), `carga` (carrega
`sql/dados` numa transação, só se as 14 tabelas estiverem vazias), API, front,
Prometheus e Grafana. `--wait` só volta quando todos os healthchecks estão
verdes; `migrator` e `carga` terminam com código 0 e saem. Medido nesta
máquina, com as imagens já construídas e o volume vazio: 42 segundos até tudo
ficar saudável, com a carga dos CSVs incluída. A primeira subida inclui o build
das imagens da API e do front e leva alguns minutos a mais, conforme a máquina
e o cache do Docker.

O Postgres tem `container_name: pgr-postgres` fixo, porque os scripts de carga
do enunciado e o `ops/benchmark/planos.sh` o chamam por esse nome; por isso só
uma stack roda por máquina. O container que o `scripts/carga.sh` cria vem deste
mesmo `docker-compose.yml` e é reaproveitado pelo `docker compose up`; se
sobrar um `pgr-postgres` de outra cópia do repositório ou de outro `-p`, o
Compose recusa o nome, e basta removê-lo (`docker rm -f pgr-postgres`) antes de
subir. As imagens construídas levam o nome do projeto do Compose, sem tag fixa.

O `api/Dockerfile` tem dois alvos: `runtime` (a API, 398 MB, sem o CLI do
Prisma) e `migrator` (o CLI e o `schema-engine`, baixado no build). Depois do
build, subir não baixa nada
([ADR 7](docs/adr/0007-migrations-com-baseline-do-schema-do-enunciado.md)).
As imagens de base têm versão fixa (`postgres:16.16-alpine3.24`,
`node:24.21.0-alpine3.24` na API e no build do front,
`nginxinc/nginx-unprivileged:1.27.5-alpine` no front, `prom/prometheus:v3.1.0`,
`grafana/grafana:11.3.1`, .NET `8.0.428`/`8.0.34` no legado), e os serviços que
ficam de pé reiniciam sozinhos (`restart: unless-stopped`).

| Serviço | Endereço |
|---|---|
| API | http://localhost:3000 |
| Front | http://localhost:8080 |
| Prometheus | http://localhost:9090 |
| Grafana (dashboard provisionado, acesso anônimo de leitura; admin com a senha de `PGR_GRAFANA_ADMIN_PASSWORD`, padrão `admin`) | http://localhost:3001 |
| Métricas da API | http://localhost:3000/metrics |
| Legado (perfil `legado`) | http://localhost:3300 |

O legado não sobe por padrão. Para compará-lo com a API no mesmo banco:

```bash
docker compose --profile legado up -d --wait
```

A imagem dele é compilada dentro do container com o SDK do .NET 8
(`ops/legado/Dockerfile`), então não é preciso SDK na máquina.

### Pelo fluxo do enunciado

Os scripts do enunciado continuam valendo e podem rodar antes ou depois do
Compose:

```bash
# Linux, macOS, WSL ou Git Bash
./scripts/carga.sh
docker compose up -d --wait
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy Bypass -File .\scripts\carga.ps1
docker compose up -d --wait
```

- **Carga antes do Compose:** o `migrator` encontra as tabelas criadas por
  `sql/schema.sql` sem histórico do Prisma, marca `0_init` como aplicada e cria
  só os índices de `1_indices`. O serviço `carga` vê o banco com dados e não faz
  nada.
- **Carga depois do Compose:** `schema.sql` usa `CREATE TABLE IF NOT EXISTS`, o
  script trunca e recarrega as tabelas, e os índices da migration continuam lá.

Os dois scripts regeneram os CSVs com a semente padrão (`20261130`) antes de
carregar; com a mesma semente, os arquivos saem idênticos aos versionados.

### Portas e variáveis

As portas do host vêm de variáveis com padrão. O Compose lê um arquivo `.env`
na raiz (ignorado pelo git); `.env.example` lista todas com o valor padrão,
então basta copiá-lo e mudar o que precisar:

```bash
cp .env.example .env      # e trocar, por exemplo, PGR_DB_PORT=54432
```

| Variável | Padrão | Uso |
|---|---|---|
| `PGR_DB_PORT` | `55432` | porta do Postgres no host (a mesma do enunciado) |
| `PGR_API_PORT` | `3000` | API |
| `PGR_WEB_PORT` | `8080` | front |
| `PGR_PROMETHEUS_PORT` | `9090` | Prometheus |
| `PGR_GRAFANA_PORT` | `3001` | Grafana |
| `PGR_LEGADO_PORT` | `3300` | legado, no perfil `legado` |
| `PGR_GRAFANA_ADMIN_PASSWORD` | `admin` | senha do admin do Grafana |

`/metrics` sem autenticação e o Grafana com `admin` e leitura anônima são
escopo de ambiente local; o motivo está no
[ADR 8](docs/adr/0008-observabilidade-com-prometheus-e-grafana.md).

**Windows:** o Hyper-V pode reservar faixas de porta dinâmicas que incluem a
55432 (nesta máquina, `55384–55483`). O sintoma é o Postgres não conseguir
publicar a porta. Para conferir e contornar:

```powershell
netsh interface ipv4 show excludedportrange protocol=tcp
```

e usar uma porta fora das faixas listadas, por exemplo `PGR_DB_PORT=54432`.
Use o mesmo valor em todos os comandos (`carga`, `compose`, testes de
paridade): se ele mudar entre um `up` e outro, o Compose recria o container do
Postgres com o novo mapeamento (o volume é preservado).

Variáveis da API, quando ela roda fora do Compose (os nomes e padrões são os
mesmos que o legado lê). A API não lê arquivo `.env`: as variáveis precisam
estar no ambiente.

| Variável | Padrão |
|---|---|
| `PORT` | `3000` |
| `DATABASE_URL` | montada a partir das `PGR_DB_*` quando ausente |
| `PGR_DB_HOST`, `PGR_DB_PORT`, `PGR_DB_NAME`, `PGR_DB_USER`, `PGR_DB_PASSWORD` | `localhost`, `55432`, `pgr_teste`, `pgr_dev`, `pgr_dev_password` |
| `DATABASE_POOL_MAX` | `10` |

### Rodando API e front fora do container

Com o Postgres do Compose de pé e as migrations aplicadas:

```bash
cd api && npm ci && npm run build && npm start      # http://localhost:3000
cd web && npm ci && npm run dev                     # http://localhost:5173, /api vai para :3000
```

Se o container `api` também estiver de pé, ele já ocupa a 3000: suba a local
em outra porta (`PORT=3010 npm start`) e aponte o front para ela
(`API_PROXY_TARGET=http://localhost:3010 npm run dev`). Com `PGR_DB_PORT`
diferente do padrão, exporte-a também para a API.

Para aplicar as migrations num banco fora do Compose: `cd api && npm run migrate:deploy`
(precisa do build).

---

## Testes

```bash
cd api && npm ci && npm test
```

Roda os três projetos do Jest: unitário, integração e e2e. Integração e e2e
sobem um Postgres próprio com Testcontainers (precisa de Docker) e aplicam as
migrations com o mesmo migrador da imagem. São 33 suítes e 597 testes, que
levam entre 40 e 50 segundos, conforme a máquina e o cache do Docker.

| Comando (em `api/`) | O que roda | Medido |
|---|---|---|
| `npm run test:unit` | domínio e casos de uso com dublês em memória | 19 suítes, 466 testes, 4 s |
| `npm run test:integration` | adaptadores Prisma contra Postgres real, teto de comandos SQL por rota, migrador | 7 suítes, 74 testes, 34 s |
| `npm run test:e2e` | a API inteira por `app.inject`: status, formato de erro, paginação, `/metrics` | 7 suítes, 57 testes, 16 s |
| `npm run lint` | ESLint (com as fronteiras de camada), `tsc` e Prettier | — |

Os scripts levam `--experimental-vm-modules` embutido: o Nest 12 é só ESM e o
Jest o carrega por `require(esm)`, que o Node 24 já traz. O mínimo é Node 24.15
porque as ferramentas de build da API (`@nestjs/schematics` e
`@angular-devkit/*`) declaram `^24.15.0` no `engines`.

Front:

```bash
cd web && npm ci && npm test        # Vitest: 12 arquivos, 142 testes
cd web && npm run lint && npm run build
```

### Paridade com o legado

Compara as respostas do legado e da API, campo a campo, no mesmo banco. Fica
fora do `npm test` porque precisa dos dois serviços no ar:

```bash
docker compose --profile legado up -d --wait
cd api && npm run test:paridade
```

São 224 requisições determinísticas (todas as plantas, níveis, turnos, filtros
de status e `top3`, pares de nível, 62 resumos espalhados pelos 20 mil ids, e
os casos de 400, 404 e 405), mais 24 comparações de paginação: o legado não
pagina, então as páginas da API (`limite` 1, 5 e 100), emendadas pelo
`proximo_cursor`, têm de repetir a única página dele. Todo campo do legado tem de existir na API com o
mesmo valor, tipo e posição; `tempo_ms` e `consultas_sql` ficam de fora. Uma
divergência só passa se estiver declarada em
`api/test/paridade/divergencias-declaradas.ts`, e o relatório no fim diz
quantos casos cada uma atingiu. Última execução: 253 testes verdes, com 8
divergências declaradas atingindo 10, 1, 4, 4, 2, 1, 0 e 0 casos, e duas sem
caso comparável. `LEGADO_URL` e `API_URL`
trocam os endereços.

### Benchmark e planos de execução

```bash
docker compose --profile legado up -d --wait
node ops/benchmark/benchmark.mjs     # grava docs/benchmark/resultado.md
sh ops/benchmark/planos.sh           # grava os planos em docs/benchmark/
```

O benchmark aceita `CONCORRENCIAS` (padrão `1,20`), `AQUECIMENTO` (20),
`REQUISICOES` (200), `LEGADO_URL`, `API_URL` e `SAIDA` (arquivo de saída). O
script de planos roda cada consulta da API com `EXPLAIN (ANALYZE, BUFFERS)`
numa transação sem os índices (desfeita no fim) e outra vez com eles; recebe
como argumento opcional o diretório de saída. Ele chama `docker exec` no
container `pgr-postgres` (ou no de `PGR_CONTAINER`), então precisa de `sh` (no
Windows, Git Bash).

**Atenção:** o `DROP INDEX` dentro da transação segura `ACCESS EXCLUSIVE` nas
tabelas até o `ROLLBACK`. Enquanto o passo sem índices roda, qualquer consulta
da API ou do legado nessas tabelas espera, e a stack parece travada. Rode sem
carga, ou contra uma cópia do banco num container à parte, com
`PGR_CONTAINER`.

---

## Rotas

Todas são `GET`. Qualquer outro método responde 405; caminho inexistente, 404.

| Rota | Filtros | Paginação | Limite padrão |
|---|---|---|---|
| `/health` | — | — | — |
| `/api/reunioes` | `plantaId`, `nivel` (`N1`–`N5`), `turno` (`A`/`B`/`C` ou `MANHA`/`TARDE`/`NOITE`) | `limite`, `cursor` | 12 |
| `/api/dashboard/:plantaId` | `dias` (1 a 30; fora disso, o padrão) | — | 10 snapshots |
| `/api/piaps` | `status`, `top3` (`true`/`1`/`sim`, `false`/`0`/`nao`) | `limite`, `cursor` | 12 |
| `/api/escalonamentos` | `nivelOrigem`, `nivelDestino` | `limite`, `cursor` | 15 |
| `/api/reunioes/:id/resumo` | — | — | — |
| `/metrics` | — | — | — |

`turno`, `dias`, `status` e `top3` não estão documentados no enunciado, mas o
legado os aceita, e a API também.

Paginação por keyset em `id`: `limite` vai de 1 a 100 (o padrão é o limite fixo
do legado) e `cursor` é o último `id` da página anterior. A resposta ganha
`proximo_cursor`, `null` na última página. `total` continua sendo o tamanho da
página, como no legado.

```bash
curl 'localhost:3000/api/reunioes?plantaId=1&nivel=N1&limite=5'
curl 'localhost:3000/api/reunioes?plantaId=1&nivel=N1&limite=5&cursor=<proximo_cursor>'
curl  localhost:3000/api/dashboard/1?dias=7
curl 'localhost:3000/api/piaps?status=ABERTO&top3=true'
curl 'localhost:3000/api/escalonamentos?nivelOrigem=N2'
curl  localhost:3000/api/reunioes/1/resumo
```

Erro sai no formato do legado, `{ "erro": "...", ...detalhes }`:

```json
{"erro":"limite inválido","valor_recebido":"0","minimo":1,"maximo":100}
```

---

## Legado × API nova

Mesmo banco, mesma massa, mesmas requisições, 200 medidas por rota depois de 20
de aquecimento. Números de [`docs/benchmark/resultado.md`](docs/benchmark/resultado.md),
concorrência 1:

| Rota | SQL por req. legado → novo | p50 legado → novo (ms) | p95 legado → novo (ms) |
|---|---|---:|---:|
| `GET /api/reunioes` | 61,0 → 4 | 398,1 → 3,3 | 433,3 → 4,9 |
| `GET /api/dashboard/:plantaId` | 95,2 → 5 | 627,0 → 3,2 | 703,8 → 5,0 |
| `GET /api/piaps` | 46,5 → 3 | 330,4 → 3,5 | 372,3 → 5,7 |
| `GET /api/escalonamentos` | 21,7 → 2,8 | 140,1 → 2,8 | 202,0 → 4,3 |
| `GET /api/reunioes/:id/resumo` | 27,3 → 7,4 (7 sem PIAP, 8 com) | 179,6 → 3,6 | 201,9 → 5,1 |

Em concorrência 20 o p50 da API fica entre 21,0 e 45,3 ms e o do legado entre
1 094,9 e 4 997,7 ms. As limitações do método (ordem fixa legado → API,
aquecimento curto, p99 com 200 amostras, uma execução) estão no fim do
arquivo de resultado. O resumo é a rota que menos ganha; o motivo medido está no próprio
arquivo de resultado e no [`DECISOES.md`](DECISOES.md#pendências-conhecidas).

`consultas_sql` e `tempo_ms` continuam em toda resposta e são medidos, não
estimados: o pool do `pg` conta cada comando enviado
([ADR 4](docs/adr/0004-numero-fixo-de-comandos-sql-por-rota.md)).

---

## Estrutura

```
api/                 API NestJS (src/, prisma/, test/)
web/                 front React + Vite (Cadência · CR Digital), servido por nginx
ops/                 carga do Compose, Prometheus, Grafana, Dockerfile do legado, benchmark
docs/adr/            decisões de arquitetura
docs/marca/          símbolo, logotipo e favicon da Cadência, para fundo claro e escuro
docs/telas/          capturas das telas do front
docs/benchmark/      resultado do benchmark e planos de execução
legado/ sql/ scripts/  material do enunciado, sem alteração
```

Commits seguem Conventional Commits em português, validados por `commitlint`;
`npm install` na raiz instala os hooks (o `pre-commit` roda o lint da API quando
há arquivo de `api/` no stage).
