# 5. Índices escolhidos pelos planos de execução

Status: aceita

## Contexto

`sql/schema.sql` só tem as chaves primárias e o `UNIQUE` de `planta.codigo`. As
consultas filtram por chave estrangeira (`reuniao_id`, `piap_id`), por par
polimórfico (`entidade_tipo`, `entidade_id`) e por `(planta_id, periodo)`, em
tabelas de 8 mil a 120 mil linhas na massa do enunciado.

Um índice tem custo de escrita e de espaço, e o banco é compartilhado com o
legado. A lista inicial de índices era uma previsão a partir das consultas; a
dúvida era quais o planejador realmente usaria.

## Decisão

**Cada índice da migration `1_indices` existe porque um plano de execução o
escolheu.** `ops/benchmark/planos.sh` roda `ANALYZE` e executa cada consulta que
a API emite com `EXPLAIN (ANALYZE, BUFFERS)` duas vezes: numa transação que
remove todos os índices fora das chaves (desfeita com `ROLLBACK`) e com os
índices. Os parâmetros incluem filtros raros e cursores no fim da tabela. Os
planos completos estão em `docs/benchmark/planos-*.txt` e o resumo em
[`planos.md`](../benchmark/planos.md).

| Índice | Consulta | Blocos lidos sem → com |
|---|---|---|
| `indicador_valor(planta_id, periodo, id)` | até 8 medições por dia no dashboard | 6 294 → 59 (18,68 → 0,31 ms) |
| `comentario(entidade_tipo, entidade_id, criado_em DESC, id DESC)` | 5 comentários mais recentes por PIAP; comentários do resumo | 7 099 → 61 (15,07 → 0,56 ms) |
| `indicador_valor(reuniao_id)` com o de meta abaixo | indicadores do resumo com a meta do dia | 1 506 → 18 |
| `meta_indicador(planta_id, periodo, indicador_id, id)` | meta do dia no dashboard e no resumo | 478 → 115 |
| `dashboard_snapshot(planta_id, periodo DESC, id DESC)` | snapshots do dashboard | 312 → 32 |
| `plano_acao(reuniao_id)` | contagem da listagem; planos do resumo | 411 → 27 |
| `piap(reuniao_id)` | contagem da listagem; PIAPs do resumo | 280 → 27 |
| `escalonamento(piap_id, id)` | escalonamentos dos PIAPs | 247 → 29 |
| `reuniao(planta_id, id)` | listagem filtrada por planta rara ou inexistente | 531 → 5 |
| `reuniao(nivel, id)` | listagem com planta e nível, num `BitmapAnd` com o anterior | 359 → 84 |
| `piap(UPPER(status), id)` | filtro de status raro ou inexistente | 298 → 2 |

A ordem das colunas também foi decidida pelo plano. A meta do dashboard filtra
por planta e por uma lista de dias (`periodo = ANY(...)`); com o indicador
antes do dia, o índice só restringia a planta e lia 512 blocos. Com o dia
antes do indicador, 115, e a meta do resumo, que filtra os três por igualdade,
continua usando o mesmo índice.

`piap(UPPER(status), id)` é de expressão porque o filtro do legado compara em
maiúsculas; um índice em `status` puro não atenderia. Ele fica só na migration,
já que o Prisma não declara índice de expressão no schema, e o `migrate diff`
contra o banco migrado sai vazio.

**Saíram dois índices previstos, `escalonamento(nivel_origem, id)` e
`escalonamento(nivel_destino, id)`, porque nenhum plano os escolheu.** Cada
nível cobre cerca de um quarto da tabela, e a chave primária já entrega as
linhas na ordem do cursor; o planejador prefere varrê-la e parar no `LIMIT`.
Mesmo o par sem nenhuma linha (`N1 → N5`) é resolvido pela chave primária,
lendo a tabela inteira (285 blocos, de 1,1 a 2,3 ms nas duas medições).

**Uma consulta foi reescrita pelo plano.** Os comentários do resumo eram
`(tipo = 'REUNIAO' AND id = $1) OR (tipo = 'PLANO' AND id IN (SELECT ...))`. O
Postgres resolvia o `OR` com um `BitmapOr` que lia todos os comentários de
plano e filtrava depois: 606 blocos, com o índice. Em duas partes ligadas por
`UNION ALL`, cada uma usa o índice que tem: 12 blocos.

## Consequências

- Nos filtros frequentes (`plantaId=3`, `nivel=N5`, `status=ABERTO`) o
  planejador fica na chave primária, que já entrega a ordem por `id` e para no
  `LIMIT`; os índices de filtro servem aos casos raros, que eram os que liam a
  tabela inteira. Isso está na tabela completa de `planos.md`, linha a linha.
- Os tempos são de uma execução com cache quente; abaixo de 0,3 ms a diferença
  é ruído. A medida que decide é a de blocos lidos, que não depende do cache.
- `piap_status_normalizado_id_idx` (o de `UPPER(status)`) não aparece no
  `schema.prisma`: quem lê só o schema não sabe que ele existe, e uma
  migration gerada às cegas poderia removê-lo sem que nenhum tipo reclamasse.
  O guarda é o teste de integração do migrador
  (`test/integration/db/migracao.spec.ts`), que compara a lista exata de
  índices criados, com esse incluído; e o `migrate diff` vazio contra o banco
  migrado mostra que o Prisma não tenta derrubá-lo.
- `planos.sh` é reprodutível com a stack de pé e serve de regressão: uma
  consulta nova entra em `ops/benchmark/consultas.sql` e o índice dela é
  justificado do mesmo jeito. O passo sem índices faz `DROP INDEX` numa
  transação e trava as tabelas até o `ROLLBACK`; o script avisa e aceita outro
  container em `PGR_CONTAINER`.
- O legado roda no mesmo banco e ganha os índices de graça nas consultas que
  coincidem; o benchmark mede os dois serviços com os índices aplicados.

## Alternativas descartadas

**Criar a lista prevista inteira.** É o que se faz sem medir. Dois dos índices
não seriam usados por plano nenhum e custariam escrita em `escalonamento` sem
contrapartida.

**Índices parciais por valor de status ou de nível.** Atenderiam um valor cada
um, e os valores vêm do cliente. O índice de expressão cobre todos.

**Índices de cobertura (`INCLUDE`) para evitar a leitura da tabela.** Não foi
medido. As consultas que usam os índices leem até uma centena de blocos e
ficam abaixo de 1 ms; o espaço que sobra para ganhar é pequeno, e as colunas que seriam
incluídas são de texto (`texto`, `problema`, `motivo`), que engordariam o
índice.
