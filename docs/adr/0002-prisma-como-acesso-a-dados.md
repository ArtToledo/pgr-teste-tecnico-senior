# 2. Prisma como acesso a dados, com SQL parametrizado onde o ORM não chega

Status: aceita

## Contexto

O legado monta SQL por concatenação de string em todos os arquivos (por
exemplo `MotorIndicadoresLegado.cs:245-248`, `ProcessadorOcorrenciasRotina.cs:136`,
`GerenciadorCrDigital.cs:726-729`), protegido apenas pela validação por regex
que precede cada concatenação. Tem três cópias do executor SQL
(`GerenciadorCrDigital.cs:34`, `MotorIndicadoresLegado.cs:45`,
`ProcessadorOcorrenciasRotina.cs:33`) e três cópias dos conversores de coluna.
Não existe um lugar que diga o formato das tabelas além de `sql/schema.sql`.

O banco é compartilhado com o legado, que precisa continuar rodando nele para
a paridade e o benchmark. Nenhuma coluna ou tipo pode mudar.

## Decisão

**Prisma 7 é a camada de acesso a dados**, com o driver `pg` por baixo
(`@prisma/adapter-pg`), para que o pool seja um `pg.Pool` que a aplicação
controla e consegue instrumentar ([ADR 4](0004-numero-fixo-de-comandos-sql-por-rota.md)).

O argumento é de time, não de desempenho. Um ORM baixa a barreira de entrada
para quem chega ao projeto: o `schema.prisma` é a descrição tipada e legível
das 14 tabelas e das relações, o cliente gerado dá autocompletar e erro de tipo
nas consultas que ele expressa, e as migrations ficam versionadas no
repositório, com `migrate diff` para conferir que o schema e o banco batem. Quem
lê um adaptador vê `findMany({ where, orderBy, take })` em vez de montar a
consulta na cabeça a partir de uma string.

`schema.prisma` saiu do `db pull` de `sql/schema.sql` e foi conferido com
`migrate diff`: a única diferença entre o banco do enunciado e o schema são os
índices ([ADR 7](0007-migrations-com-baseline-do-schema-do-enunciado.md)).

**Onde o ORM não expressa a consulta, `$queryRaw` com template parametrizado**,
isolado no adaptador da rota. Nenhum valor entra por concatenação; as partes
opcionais do `WHERE` são montadas com `Prisma.sql` e `Prisma.join`. Os casos:

| Rota | Consulta crua | Por que o ORM não serve |
|---|---|---|
| reuniões | página com a planta por `LEFT JOIN` | o filtro de turno compara `EXTRACT(HOUR FROM inicio)`; `plantaId` é comparado como `bigint`, para que um id acima de INT4 devolva lista vazia como no legado |
| dashboard | até 8 medições por dia | top-N por grupo: `unnest` dos dias com `CROSS JOIN LATERAL ... ORDER BY id LIMIT 8` |
| dashboard | meta do dia | `DISTINCT ON (indicador_id, periodo)` ordenado por `id` |
| piaps | página com o autor | o filtro do legado é `UPPER(status) = valor`, que o modo `insensitive` do Prisma não reproduz |
| piaps | 5 comentários mais recentes por PIAP | top-N por grupo com `LATERAL` |
| escalonamentos | anteriores da cadeia | CTE recursiva com limite de saltos |
| resumo | reunião, participantes, pilares, medições com a meta do dia, planos, comentários | o `include` do Prisma emite um comando por relação (medido: reunião + planta + presenças + pessoa = 4 comandos); com `LEFT JOIN` é um por bloco. A meta do dia é um `LATERAL`, e os comentários de reunião e de plano são um `UNION ALL` ([ADR 5](0005-indices-guiados-pelos-planos-de-execucao.md)) |

O índice de expressão `piap(UPPER(status), id)` também fica só na migration:
o Prisma não declara índice de expressão no schema.

## Consequências

- O custo é real e precisa ser dito: nos cinco adaptadores há 12 consultas com
  `$queryRaw` e 10 chamadas do ORM (`findUnique`, `findMany`, `groupBy`), sem
  contar o `SELECT 1` do `/health`, que fica fora dos módulos. O
  resumo é quase todo SQL. O Prisma continua sendo o dono do schema, das
  migrations, dos tipos das tabelas e das consultas simples; o SQL fica onde a
  forma da consulta decide o número de comandos e o plano de execução.
- O tipo de uma consulta crua é declarado à mão (`$queryRaw<LinhaDaReuniao[]>`)
  e não é conferido contra o schema. Quem garante que a coluna existe e tem o
  tipo esperado é o teste de integração contra Postgres real, que cobre cada
  adaptador.
- O cliente do Prisma 7 roda sem binário nativo, sobre o adaptador `pg`; o CLI
  de migrations precisa do `schema-engine`. Por isso o CLI `prisma` é
  dependência de desenvolvimento e o `api/Dockerfile` tem dois alvos: `runtime`
  (a API, sem o CLI nem o engine) e `migrator` (com o CLI e o engine baixado no
  build da imagem). Nada é baixado ao subir; o detalhe está no
  [ADR 7](0007-migrations-com-baseline-do-schema-do-enunciado.md).
- `BIGINT` chega como `bigint` do JavaScript; o presenter converte para
  `number` antes de serializar, e ids acima de 2^53 são recusados na entrada
  com 400.

## Alternativas descartadas

**`pg` com SQL puro em todas as consultas.** Dá mais controle e menos uma
camada; metade das consultas já é SQL. Em troca, toda consulta vira string com
tipo declarado à mão, não há schema legível em um lugar, e migrations, geração
de tipos e conferência de drift teriam de ser montadas por fora. É mais código
manual e uma barreira maior para quem chega, para ganhar controle sobre as
consultas simples, que não precisam dele.

**Query builder (Kysely, Knex).** Expressaria `LATERAL` e `DISTINCT ON` com
tipos, o que eliminaria parte do SQL cru. Não traz migrations com detecção de
drift nem um schema declarativo, e seria uma ferramenta a mais para o time
aprender no lugar de uma que cobre o caso comum.

**Prisma sem SQL cru, aceitando o `include`.** Cada relação do resumo
(pessoa, pilar, indicador, dono do plano, autor) viraria um comando a mais, e
as listas com top-N por grupo trariam todas as linhas do grupo para cortar em
memória. O número de comandos continuaria fixo, mas maior, e o volume lido
cresceria com os dados.
