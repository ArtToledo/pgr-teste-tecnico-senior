# 7. Migrations com baseline do schema do enunciado

Status: aceita

## Contexto

O banco pode chegar por dois caminhos:

1. **Vazio**, quando alguém roda só `docker compose up`.
2. **Já carregado pelos scripts do enunciado** (`scripts/carga.sh` ou
   `carga.ps1`), que aplicam `sql/schema.sql` e fazem `COPY` dos CSVs. É o fluxo
   que o avaliador conhece.

No segundo caminho as tabelas existem, mas não há histórico do Prisma. Um
`prisma migrate deploy` ingênuo tentaria criar as tabelas de novo e falharia;
um `db push` poderia alterar o schema que o legado usa.

## Decisão

**Duas migrations.** `0_init` é `sql/schema.sql` copiado sem edição. `1_indices`
são os índices ([ADR 5](0005-indices-guiados-pelos-planos-de-execucao.md)),
gerados por `prisma migrate diff` (mais o índice de expressão, que o schema
não declara). Índice novo entra em migration própria.

**Um migrador que reconhece o banco do enunciado** (`api/src/scripts/migracao.ts`,
rodado como `node dist/scripts/migrar.js` pelo serviço `migrator` do Compose e
por `npm run migrate:deploy`):

```
se a tabela reuniao existe e 0_init não está registrada como concluída
    prisma migrate resolve --applied 0_init
prisma migrate deploy
```

Em banco vazio, `migrate deploy` aplica as duas. Em banco carregado pelos
scripts, `0_init` é marcada como aplicada e só `1_indices` roda. Rodar de novo
não muda nada.

**A carga do Compose é separada e idempotente.** O serviço `carga` usa o `psql`
da própria imagem do Postgres para carregar `sql/dados` numa única transação,
e só quando as 14 tabelas estão vazias. Ele não chama `scripts/carga.*` nem
regenera os CSVs.

## Consequências

- Os dois caminhos, e a segunda execução, estão cobertos por teste de
  integração (`test/integration/db/migracao.spec.ts`). O setup global dos
  testes usa o mesmo migrador, então cada suíte de integração e e2e começa de
  um banco migrado pelo código de produção.
- Rodar `scripts/carga.*` depois do Compose também funciona: `schema.sql` usa
  `CREATE TABLE IF NOT EXISTS`, o script trunca e recarrega, e os índices
  continuam lá. Verificado com os dois scripts sobre a stack de pé.
- O `migrator` é um alvo próprio do `api/Dockerfile`. O estágio `deps` roda o
  `postinstall` do `@prisma/engines` depois do `npm ci --ignore-scripts`, então
  o `schema-engine` entra na camada da imagem no build, e o `migrator` não
  acessa a rede ao subir. Verificado com o `migrator` numa rede Docker
  `internal: true` (sem saída para a internet, só o Postgres): `docker compose
  up -d --build --wait` terminou com a stack inteira saudável. O build fixa
  `--network-family-autoselection-attempt-timeout=2000` porque, nesta máquina,
  o `fetch` do Node estourava o tempo padrão de 250 ms por tentativa de
  conexão e o download falhava com `ETIMEDOUT`.
- O CLI `prisma` é dependência de desenvolvimento. A imagem `runtime` da API
  poda dependências de desenvolvimento e opcionais (o CLI entra na árvore como
  par opcional do `@prisma/client`), e a do `migrator` poda só as de
  desenvolvimento. Medido com `docker images`: a imagem da API foi de 723 MB
  (368 MB de `node_modules`) para 398 MB (117 MB); a do `migrator` tem 755 MB
  (390 MB de `node_modules`) e roda uma vez por subida.
- `1_indices` foi ajustada no lugar, em vez de ganhar uma terceira migration,
  quando os planos mudaram a ordem de colunas da meta: nada tinha sido
  publicado. Daqui em diante, migration aplicada não se edita.

## Alternativas descartadas

**`prisma db push`.** Sincroniza sem histórico e pode propor mudança destrutiva
quando o schema e o banco divergem. Num banco compartilhado com o legado, o
histórico versionado é o que permite saber o que foi aplicado.

**Exigir banco vazio.** Quebraria o fluxo do enunciado, que é o primeiro que o
avaliador vai tentar.

**`0_init` gerada pelo Prisma a partir do schema.** Seria equivalente em
estrutura, mas não idêntica em texto ao `schema.sql`. Copiar o arquivo do
enunciado deixa claro que a migration inicial é o banco do legado, sem
interpretação.
