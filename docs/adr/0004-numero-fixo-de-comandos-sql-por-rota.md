# 4. Número fixo de comandos SQL por rota, medido no driver

Status: aceita

## Contexto

Todas as rotas do legado fazem N+1: uma consulta para a página e, dentro do
laço, uma ou mais consultas por item, às vezes por item de item. E cada
consulta abre uma conexão nova, porque a connection string desliga o pool
(`Pooling=false`, `Program.cs:74-81`). Os laços:

| Rota | Consultas dentro do laço | `consultas_sql` medido no legado (média / máx.) |
|---|---|---:|
| reuniões | planta (`GerenciadorCrDigital.cs:223`), presenças (257), PIAPs (284), planos (300), pilares (327), por reunião | 61,0 / 61 |
| dashboard | medições do dia por snapshot (`MotorIndicadoresLegado.cs:245`), definição de indicador de reserva (278) e meta por medição (288) | 95,2 / 96 |
| piaps | autor (`ProcessadorOcorrenciasRotina.cs:246`), escalonamentos (261), comentários (299) e autor de cada comentário (316) | 46,5 / 49 |
| escalonamentos | PIAP (459), planta (473), anterior (500) e cada salto da cadeia (524) | 21,7 / 29 |
| resumo | pessoa por participante (`GerenciadorCrDigital.cs:559`), pilar por pilar (617), indicador (675) e meta (726) por medição, dono (785) e comentários (798) por plano, autor por comentário (878) | 27,3 / 31 |

Os números são os que o próprio legado devolve em `consultas_sql`, nas
requisições do [benchmark](../benchmark/resultado.md). O tempo do legado cresce
com eles: cada consulta paga uma conexão TCP e uma autenticação.

## Decisão

**Uma consulta por bloco de dados, nunca por item.** Os filhos de uma página
saem em lote (`reuniao_id IN (...)`, `unnest(ids)` com `LATERAL`), e os blocos
que não dependem um do outro saem em paralelo pelo pool. Contagens vão para o
banco (`groupBy`), não para a memória.

| Rota | Comandos | Composição | Teto no teste de integração |
|---|---:|---|---:|
| reuniões | 4 | página com a planta; presenças, PIAPs e planos agrupados por reunião, em paralelo | 6 |
| dashboard | 5 | planta; snapshots; medições, metas e indicadores, em paralelo | 5 |
| piaps | 3 | página com o autor; escalonamentos e 5 comentários por PIAP, em paralelo | 5 |
| escalonamentos | 2 ou 3 | página com o resumo do PIAP (o `findMany` com relação emite dois); a cadeia de anteriores numa CTE recursiva, só se algum item tiver anterior | 4 |
| resumo | 8 | reunião com a planta; participantes, pilares, medições com a meta do dia, planos, comentários e PIAPs com escalonamentos, em paralelo | 9 |

Os caminhos curtos também têm número fixo: planta ou reunião inexistente custa
1 comando, página vazia de reuniões ou de PIAPs custa 1, dashboard sem
snapshot na janela custa 2.

**O teto é verificado.** Cada adaptador tem um teste de integração, contra
Postgres real, que mede os comandos com uma massa maior e compara com o teto da
tabela. Uma mudança que reintroduza consulta por item quebra o teste.

**`consultas_sql` é contado no driver, não estimado.** O Prisma recebe um
`pg.Pool` (`PoolQueContaComandos`) que registra cada `pool.query` e embrulha o
cliente entregue por `connect()`, para contar também `BEGIN`, `COMMIT` e os
comandos de uma transação. O contador vive num `AsyncLocalStorage` aberto por
um interceptor global no início da requisição; o caso de uso lê `tempo_ms` e
`consultas_sql` pela porta `MEDIDOR_DA_REQUISICAO` depois da última consulta.

## Consequências

- O benchmark mostra a mudança: 61 → 4, 95,2 → 5, 46,5 → 3, 21,7 → 2,8 e
  27,3 → 7,4 comandos por requisição (o resumo faz 7 ou 8), com p50 de 49× a
  194× menor em concorrência 1.
- O número de comandos não depende mais do tamanho da página nem do conteúdo
  dos itens. `limite=100` custa os mesmos 4 comandos que `limite=12` na
  listagem de reuniões, e os mesmos 3 na de PIAPs.
- Contar no cliente reaproveitado pelo pool vazaria entre requisições: com a
  conexão disputada, o `pg-pool` entrega o cliente no callback de quem o
  liberou, isto é, no contexto assíncrono de outra requisição. Por isso a
  contagem acontece no ponto da chamada. Um teste de integração prova o
  isolamento com pool de uma conexão e quatro requisições concorrentes.
- O resumo faz 8 comandos quando a reunião tem PIAP e 7 quando não tem. A
  primeira versão usava o `select` aninhado do Prisma, que buscava
  escalonamentos com `piap_id IN (NULL)` mesmo sem PIAP; agora os
  escalonamentos são buscados à parte, só quando há PIAP, e o teste de
  integração fixa a diferença de exatamente um comando. Na massa do
  enunciado, 12 000 das 20 000 reuniões não têm PIAP.
- `tempo_ms` mede do interceptor até a leitura do medidor, como o legado: não
  inclui a serialização da resposta. A latência de ponta a ponta está no
  histograma de `/metrics`.

## Alternativas descartadas

**Uma única consulta por rota com `json_agg`.** Chegaria a 1 comando por rota.
Em troca, o formato da resposta e parte das regras migrariam para SQL, onde não
há teste unitário, e o plano de execução de uma consulta com cinco subconsultas
correlacionadas fica mais difícil de ler e de indexar. Essa forma não foi
medida. O que foi medido aponta para outro lado: o gargalo do resumo sob carga
é CPU do Postgres, não o pool nem o número de idas ao banco
([resultado](../benchmark/resultado.md)).

**DataLoader por relação.** Resolve N+1 em grafos de resolução dinâmicos, como
GraphQL. Aqui a forma de cada resposta é fixa e conhecida, e o lote explícito
no adaptador é mais simples de ler e de medir.

**Contador incrementado à mão no adaptador**, como o legado faz com
`ctx.IncrementarSql()`. Depende de disciplina e erra com o ORM: um `findMany`
com relação emite dois comandos, um `include` emite um por relação. Medir no
driver conta o que de fato foi para o banco.
