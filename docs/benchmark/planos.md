# Planos de execução das consultas da API

Medido em 2026-12-07, Postgres 16 (container `postgres:16-alpine`), com a massa
de `sql/dados` (20 000 reuniões, 64 000 medições, 64 000 metas, 25 000
comentários, 13 223 escalonamentos) e as migrations `0_init` e `1_indices`
aplicadas. Cada consulta é a que a API emite, com os parâmetros trocados por
valores representativos, incluindo filtros e cursores no fim da tabela.

Para reproduzir, com a stack de pé:

```bash
sh ops/benchmark/planos.sh
```

O script roda `ANALYZE`, executa `ops/benchmark/consultas.sql` uma vez numa
transação que remove todos os índices além de chaves primárias e únicas
(desfeita com `ROLLBACK`) e outra vez com os índices, e grava os planos
completos em `planos-sem-indices.txt` e `planos-com-indices.txt`.

"Blocos" é o total de blocos de 8 kB lidos pelo nó raiz (`Buffers: shared`).
Os tempos são de uma execução, com cache quente; abaixo de 0,3 ms a diferença
é ruído.

| Consulta | Sem índices (ms) | Blocos | Com índices (ms) | Blocos | Índice da migration no plano |
|---|---:|---:|---:|---:|---|
| reunioes: sem filtro | 0.13 | 19 | 0.17 | 19 | — |
| reunioes: plantaId=3 | 0.09 | 8 | 0.09 | 8 | — |
| reunioes: plantaId=999 (planta inexistente) | 1.66 | 531 | 0.09 | 5 | `reuniao_planta_id_id_idx` |
| reunioes: plantaId=3, cursor=19000 | 0.14 | 14 | 0.25 | 14 | — |
| reunioes: nivel=N5 | 0.15 | 29 | 0.14 | 29 | — |
| reunioes: nivel=N5, cursor=19900 | 0.20 | 7 | 0.13 | 10 | — |
| reunioes: turno=C | 0.14 | 24 | 0.08 | 24 | — |
| reunioes: plantaId=3, nivel=N5, turno=B, cursor=15000 | 0.70 | 151 | 1.84 | 151 | — |
| reunioes: plantaId=12, nivel=N5, turno=C | 1.49 | 359 | 0.88 | 84 | `reuniao_nivel_id_idx`, `reuniao_planta_id_id_idx` |
| reunioes: presencas agrupadas | 0.10 | 30 | 0.13 | 30 | — |
| reunioes: piaps agrupados | 1.06 | 280 | 0.10 | 27 | `piap_reuniao_id_idx` |
| reunioes: planos agrupados | 1.87 | 411 | 0.06 | 27 | `plano_acao_reuniao_id_idx` |
| dashboard: planta | 0.01 | 1 | 0.01 | 1 | — |
| dashboard: snapshots, dias=30 | 2.75 | 312 | 0.17 | 32 | `dashboard_snapshot_planta_id_periodo_id_idx` |
| dashboard: metas do dia | 2.78 | 478 | 0.44 | 115 | `meta_indicador_planta_id_periodo_indicador_id_id_idx` |
| dashboard: indicadores | 0.02 | 1 | 0.02 | 1 | — |
| dashboard: medicoes do dia | 18.68 | 6294 | 0.31 | 59 | `indicador_valor_planta_id_periodo_id_idx` |
| piaps: sem filtro | 0.09 | 25 | 0.06 | 25 | — |
| piaps: status=ABERTO | 0.09 | 26 | 0.08 | 26 | — |
| piaps: status=CONCLUIDO, cursor=7900 | 0.16 | 9 | 0.10 | 30 | — |
| piaps: status=INEXISTENTE | 2.35 | 298 | 0.10 | 2 | `piap_status_normalizado_id_idx` |
| piaps: top3=true, status=EM_ANALISE, cursor=6000 | 0.62 | 79 | 0.15 | 30 | — |
| piaps: comentarios recentes | 15.07 | 7099 | 0.56 | 61 | `comentario_entidade_tipo_entidade_id_criado_em_id_idx` |
| piaps: escalonamentos | 1.08 | 247 | 0.06 | 29 | `escalonamento_piap_id_id_idx` |
| escalonamentos: sem filtro | 0.05 | 3 | 0.06 | 3 | — |
| escalonamentos: nivelOrigem=N1 | 0.06 | 4 | 0.06 | 4 | — |
| escalonamentos: nivelOrigem=N4, cursor=13000 | 0.03 | 4 | 0.06 | 4 | — |
| escalonamentos: nivelDestino=N5 | 0.03 | 3 | 0.07 | 3 | — |
| escalonamentos: nivelOrigem=N1, nivelDestino=N5 | 1.08 | 285 | 2.32 | 285 | — |
| escalonamentos: nivelOrigem=N2, nivelDestino=N3, cursor=10000 | 0.05 | 4 | 0.13 | 4 | — |
| escalonamentos: resumo dos piaps | 0.06 | 34 | 0.08 | 34 | — |
| escalonamentos: cadeia recursiva | 0.24 | 48 | 0.18 | 51 | — |
| resumo: reuniao | 0.08 | 4 | 0.08 | 4 | — |
| resumo: participantes | 0.10 | 6 | 0.17 | 6 | — |
| resumo: pilares | 0.07 | 5 | 0.08 | 5 | — |
| resumo: indicadores com a meta do dia | 5.76 | 1506 | 0.19 | 18 | `indicador_valor_reuniao_id_idx`, `meta_indicador_planta_id_periodo_indicador_id_id_idx` |
| resumo: planos de acao | 1.10 | 411 | 0.13 | 6 | `plano_acao_reuniao_id_idx` |
| resumo: piaps | 0.76 | 275 | 0.07 | 2 | `piap_reuniao_id_idx` |
| resumo: escalonamentos dos piaps | 0.98 | 247 | 0.07 | 5 | `escalonamento_piap_id_id_idx` |
| resumo: comentarios da reuniao e dos planos | 4.55 | 1498 | 0.23 | 12 | `comentario_entidade_tipo_entidade_id_criado_em_id_idx`, `plano_acao_reuniao_id_idx` |
| resumo: comentarios da reuniao e dos planos, forma anterior com OR | 3.88 | 955 | 2.24 | 606 | `comentario_entidade_tipo_entidade_id_criado_em_id_idx`, `plano_acao_reuniao_id_idx` |

## Índices da migration `1_indices` e o que justifica cada um

| Índice | Consulta que o usa | Efeito medido |
|---|---|---|
| `reuniao(planta_id, id)` | listagem de reuniões filtrada por planta pouco frequente ou inexistente; combinado com `nivel` num `BitmapAnd` | planta inexistente: 531 → 5 blocos; planta 12 + N5 + turno C: 359 → 84 blocos |
| `reuniao(nivel, id)` | mesma listagem, filtro por nível combinado com planta | ver linha acima; nos filtros frequentes o planejador fica na chave primária, que já entrega a ordem por `id` |
| `piap(reuniao_id)` | contagem de PIAPs da listagem de reuniões; PIAPs do resumo | 280 → 27 blocos |
| `piap(UPPER(status), id)` | filtro de status de `/api/piaps` quando o status é raro ou não existe | status inexistente: 298 → 2 blocos. Nos status frequentes o planejador fica na chave primária |
| `plano_acao(reuniao_id)` | contagem de planos da listagem; planos e comentários de plano do resumo | 411 → 27 blocos |
| `indicador_valor(reuniao_id)` | indicadores do resumo | 1 506 → 18 blocos (junto com o índice de meta) |
| `indicador_valor(planta_id, periodo, id)` | até 8 medições por dia do dashboard (`LATERAL ... ORDER BY id LIMIT 8`) | 6 294 → 59 blocos; 18,7 → 0,3 ms |
| `meta_indicador(planta_id, periodo, indicador_id, id)` | meta do dia no dashboard (`periodo = ANY(...)`) e no resumo (os três por igualdade) | 478 → 115 blocos. A ordem anterior, com o indicador antes do dia, só restringia a planta: 512 blocos |
| `escalonamento(piap_id, id)` | escalonamentos dos PIAPs da listagem e do resumo | 247 → 29 blocos |
| `comentario(entidade_tipo, entidade_id, criado_em DESC, id DESC)` | 5 comentários mais recentes por PIAP; comentários da reunião e dos planos | 7 099 → 61 blocos; 15 → 0,6 ms |
| `dashboard_snapshot(planta_id, periodo DESC, id DESC)` | snapshots do dashboard em ordem de período | 312 → 32 blocos |

Retirados do desenho inicial porque nenhum plano os escolheu:
`escalonamento(nivel_origem, id)` e `escalonamento(nivel_destino, id)`. Cada
nível cobre cerca de um quarto da tabela, e a chave primária já devolve na
ordem do cursor; mesmo o par sem nenhuma linha (`N1 → N5`) é resolvido pela
chave primária, lendo a tabela inteira (285 blocos, de 1,1 a 2,3 ms nas duas medições).

## Consulta reescrita

Os comentários do resumo eram buscados com
`WHERE (tipo = 'REUNIAO' AND id = $1) OR (tipo = 'PLANO' AND id IN (SELECT ...))`.
O Postgres resolvia o `OR` com um `BitmapOr` que lia todos os comentários do
tipo PLANO e filtrava depois: 606 blocos com o índice. Em duas partes ligadas
por `UNION ALL`, cada uma usa o índice que tem: 12 blocos. A linha
"forma anterior com OR" da tabela mostra a consulta antiga.

## Uma observação sobre o legado

O legado busca participantes, pilares, indicadores, planos, PIAPs e
comentários do resumo sem `ORDER BY`. A ordem que ele devolve depende do plano:
com o índice de comentário, os comentários da reunião 1 saem do mais novo para
o mais antigo; sem ele, na ordem física da tabela. A API ordena por `id`, e a
suíte de paridade compara essas listas pela identidade dos itens.
