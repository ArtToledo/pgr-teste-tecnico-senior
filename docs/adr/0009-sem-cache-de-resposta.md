# 9. Sem cache de resposta nem Redis

Status: aceita

## Contexto

As cinco rotas são de leitura, e cache é a resposta reflexa para leitura
lenta. O legado já tem a sua versão disso: dicionários estáticos em memória
(`Program.cs:31-32`, `CacheNomesPlanta` e `CachePessoasRecentes`) sem expiração
nem invalidação, protegidos por um `lock` global (`Program.cs:43`). O segundo é
só escrito, nunca lido.

A lentidão do legado, porém, não vem de dado caro de calcular. Vem de N+1 com
uma conexão nova por consulta e de tabelas sem índice
([ADR 4](0004-numero-fixo-de-comandos-sql-por-rota.md),
[ADR 5](0005-indices-guiados-pelos-planos-de-execucao.md)).

## Decisão

**Nenhum cache de resposta na API, em processo ou externo.** A API não guarda
estado entre requisições além do pool de conexões. Toda resposta reflete o
banco no momento da consulta. O único cache do sistema é o do front, no
navegador de cada usuário: o TanStack Query considera uma resposta fresca por
30 segundos ([ADR 11](0011-front-react-vite-e-proxy-nginx.md)).

A decisão é sustentada pelos números do [benchmark](../benchmark/resultado.md),
medidos sem cache:

| Concorrência | p50 da API por rota | p95 da API por rota |
|---:|---|---|
| 1 | 2,8 a 3,6 ms | 4,3 a 5,7 ms |
| 20 | 21,0 a 45,3 ms | 33,0 a 69,3 ms |

Em concorrência 1 a API responde em menos de 4 ms; um cache trocaria uma ida ao Postgres
por uma ida ao Redis, sem ganho que valha a nova peça.

## Consequências

- Não há invalidação para errar. A API não tem caminho de escrita: quem grava
  nessas tabelas é outro sistema (neste repositório, só a carga). Um cache aqui só
  poderia expirar por tempo, e cada TTL seria uma janela em que dashboard e
  resumo mostram um semáforo que já mudou.
- O lugar onde um cache faria diferença está identificado. Sob concorrência 20,
  o resumo é a rota que menos ganha sobre o legado (27,6× em req/s; p50 de
  42,2 ms) e o gargalo medido é CPU do Postgres (cerca de 170%, contra cerca de
  75% da API, numa VM de 4 CPUs), não o pool: a mesma carga contra instâncias
  extras com `DATABASE_POOL_MAX` 10 e 30 deu p50 de 32 a 44 ms nas duas, sem
  vantagem para o pool maior (medição manual, anterior à retirada do comando
  evitável do resumo). O comando evitável já saiu; se uma meta de carga exigir
  mais, o próximo passo é um cache do resumo por reunião, com TTL curto e
  decidido junto com quem grava os dados.
- Sem estado em processo, a API escala horizontalmente sem coordenação: duas
  instâncias atrás de um balanceador respondem igual.

## Alternativas descartadas

**Redis com cache das respostas por URL e TTL.** Uma dependência a mais no
Compose, no CI e na operação, e uma janela de dado velho, para ganhar alguns
milissegundos numa rota que já responde em menos de 4 ms. O enunciado não define meta de
carga que a API atual não atenda.

**Cache em memória do processo (LRU).** Sem a dependência externa, mas cada
instância teria a sua cópia, com expirações em momentos diferentes: duas
requisições seguidas para o mesmo resumo poderiam devolver semáforos
diferentes conforme a instância.

**Visões materializadas para o dashboard.** Pré-calculariam o que hoje são três
consultas com índice. Exigem uma rotina de atualização e trazem o mesmo
problema de dado velho do cache, num banco que o legado também usa.
