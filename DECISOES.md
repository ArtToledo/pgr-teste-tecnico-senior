# Decisões

Este arquivo é o que o enunciado pede no item 5: as escolhas técnicas, as
estratégias de otimização e os trade-offs. Cada decisão de arquitetura está
inteira num ADR em [`docs/adr/`](docs/adr); aqui fica o diagnóstico, o resumo de
cada decisão com o número que a sustenta, o que mudou de comportamento em
relação ao legado e o que ficou de fora.

Os números vêm de duas medições versionadas, feitas na mesma máquina e no mesmo
banco: [`docs/benchmark/resultado.md`](docs/benchmark/resultado.md) (legado ×
API, 200 requisições por rota, concorrência 1 e 20) e
[`docs/benchmark/planos.md`](docs/benchmark/planos.md) (`EXPLAIN (ANALYZE,
BUFFERS)` de cada consulta, com e sem índices).

---

## 1. Diagnóstico do legado

O legado tem 3 423 linhas em quatro arquivos `.cs`. Os problemas abaixo são os
que determinaram o desenho do serviço novo.

| Problema | Onde | Efeito medido ou observável |
|---|---|---|
| **N+1 em todas as rotas.** Uma consulta para a página e outras dentro do laço, por item e às vezes por item de item. | laços em `GerenciadorCrDigital.cs:183-330` (reuniões) e `:530-880` (resumo), `MotorIndicadoresLegado.cs:181-381` (dashboard), `ProcessadorOcorrenciasRotina.cs:226-340` (PIAPs) e `:443-560` (escalonamentos) | `consultas_sql` médio por requisição: reuniões 61,0; dashboard 95,2; PIAPs 46,5; escalonamentos 21,7; resumo 27,3 |
| **Conexão nova por consulta.** A connection string desliga o pool. | `Program.cs:74-81` (`Pooling=false`, com o comentário sobre um incidente do turno C) | cada uma das consultas acima abre conexão TCP e autentica; p50 de 140,1 a 627,0 ms com um cliente só |
| **Nenhum índice além das chaves.** | `sql/schema.sql` | as medições do dashboard leem 6 294 blocos por consulta sem índice; os comentários dos PIAPs, 7 099 |
| **SQL concatenado.** Valores entram na string; a proteção é a validação por regex que precede cada concatenação. | por exemplo `MotorIndicadoresLegado.cs:245-248`, `ProcessadorOcorrenciasRotina.cs:206`, `GerenciadorCrDigital.cs:149` | um filtro novo sem a regex correspondente vira injeção |
| **Três cópias do executor SQL e dos conversores.** | executores em `GerenciadorCrDigital.cs:34`, `MotorIndicadoresLegado.cs:45`, `ProcessadorOcorrenciasRotina.cs:33`; conversores em `GerenciadorCrDigital.cs:1137-1259`, `MotorIndicadoresLegado.cs:773-860`, `ProcessadorOcorrenciasRotina.cs:692-762` | — |
| **Estado global estático e mutável, com `lock` global.** Caches sem expiração, contadores, históricos em memória. | `Program.cs:21-43`, `GerenciadorCrDigital.cs:12-15`, `MotorIndicadoresLegado.cs:13-16`, `ProcessadorOcorrenciasRotina.cs:12-14` | toda requisição disputa `TravaGlobal`; `CachePessoasRecentes` é escrito e nunca lido |
| **Erro engolido.** `catch` vazio ou que só guarda a mensagem num campo estático e segue. | `Program.cs:101` e `:124` (vazios), `MotorIndicadoresLegado.cs:402` (vazio); `GerenciadorCrDigital.cs:335`, `:579`, `:742` (guardam em `UltimoErroSilenciado`) | uma falha ao buscar a pessoa de um participante do resumo, ou os pilares de uma reunião da listagem, segue com 200 e o dado incompleto |
| **500 vaza a mensagem da exceção.** | `Program.cs:383-387`, `GerenciadorCrDigital.cs:438-442`, `MotorIndicadoresLegado.cs:442-446` | `detalhe` com o texto do Npgsql; o `/health` em falha devolve o erro do banco |
| **Regra de semáforo duplicada e divergente.** | dashboard em `MotorIndicadoresLegado.cs:454-500`; resumo em `GerenciadorCrDigital.cs:690-718` | OEE entre 75 e 85 sai AMARELO no dashboard e VERDE no resumo da mesma reunião ([ADR 6](docs/adr/0006-regra-unica-de-semaforo.md)) |
| **`LIMIT` sem `ORDER BY`.** | medições do dia `MotorIndicadoresLegado.cs:245-248` (`LIMIT 8`) e meta do dia `:288-291` (`LIMIT 1`) | quais 8 medições e qual meta aparecem depende do plano escolhido pelo Postgres |
| **Listas do resumo sem `ORDER BY`.** | participantes, pilares, indicadores, planos, comentários de plano, PIAPs e comentários da reunião (`GerenciadorCrDigital.cs:530`, `598`, `646`, `766`, `798`, `829`, `863`) | a ordem muda com o plano: com o índice de comentário, os comentários da reunião 1 saem do mais novo para o mais antigo; sem ele, na ordem física |
| **Regras calculadas e descartadas.** | status de tempo e líderes (`GerenciadorCrDigital.cs:253-370`), termômetro de ocorrências (`ProcessadorOcorrenciasRotina.cs:58-90`), prioridade do PIAP (`:600-672`), tipo de movimento (`GerenciadorCrDigital.cs:976-1016`), profundidade da cadeia (`ProcessadorOcorrenciasRotina.cs:495-553`), saúde da planta (`MotorIndicadoresLegado.cs:529-687`), presentes, ausentes e pilar mais demorado do resumo (`GerenciadorCrDigital.cs:536-630`) | o custo de calcular é pago e o resultado vai para um dicionário estático ou um log em memória |

---

## 2. O que foi feito e por quê

| Decisão | Por quê, em uma frase | Número que sustenta | ADR |
|---|---|---|---|
| NestJS 12 + Fastify, três camadas por módulo, fronteira verificada pelo ESLint | as regras que o legado descartava precisam ser testáveis sem banco, e uma fronteira que não falha o lint não se sustenta | 466 testes unitários em cerca de 4 s | [1](docs/adr/0001-nestjs-fastify-e-camadas-verificadas-pelo-lint.md) |
| Prisma como acesso a dados, com `$queryRaw` parametrizado onde o ORM não expressa a consulta | o ORM baixa a barreira de entrada do time (schema tipado e legível, migrations versionadas); o SQL fica onde a forma da consulta decide o desempenho | 12 consultas cruas e 10 do ORM nos adaptadores dos módulos, fora o `SELECT 1` do `/health` | [2](docs/adr/0002-prisma-como-acesso-a-dados.md) |
| Contrato do legado preservado; campos novos só aditivos; paginação por keyset | o consumidor do legado troca de serviço sem mudar nada, e ganha as regras e a próxima página | 224 requisições comparadas campo a campo, mais 24 paginações emendadas pelo cursor | [3](docs/adr/0003-contrato-do-legado-campos-aditivos-e-paginacao.md) |
| Número fixo de comandos SQL por rota, com teto em teste de integração; `consultas_sql` contado no driver | o tempo do legado cresce com o número de consultas; fixar o número fixa o custo | 61 → 4, 95,2 → 5, 46,5 → 3, 21,7 → 2,8, 27,3 → 7,4 | [4](docs/adr/0004-numero-fixo-de-comandos-sql-por-rota.md) |
| Índices escolhidos por `EXPLAIN (ANALYZE, BUFFERS)`; dois índices previstos retirados | índice que nenhum plano usa só custa escrita | medições do dashboard 6 294 → 59 blocos; comentários 7 099 → 61 | [5](docs/adr/0005-indices-guiados-pelos-planos-de-execucao.md) |
| Uma regra de semáforo no domínio, com o erro do resumo corrigido | duas cópias da regra já divergiram uma vez | 10 casos da paridade atingidos | [6](docs/adr/0006-regra-unica-de-semaforo.md) |
| Migrations com baseline: `0_init` marcada como aplicada quando o banco veio dos scripts do enunciado | o fluxo do avaliador e o `docker compose up` do zero precisam dar no mesmo banco | coberto por teste de integração nos dois caminhos, no banco carregado pela metade e com dois migradores em paralelo | [7](docs/adr/0007-migrations-com-baseline-do-schema-do-enunciado.md) |
| `/metrics` com histograma de duração e de comandos SQL por rota; Prometheus e Grafana provisionados | `consultas_sql` numa resposta é um ponto; o histograma mostra a regressão | seis painéis, rótulo de rota de baixa cardinalidade | [8](docs/adr/0008-observabilidade-com-prometheus-e-grafana.md) |
| Sem cache de resposta nem Redis | a lentidão era N+1, pool e índice; com isso resolvido, a API responde em menos de 4 ms e não tem caminho de escrita para invalidar cache | p50 de 2,8 a 3,6 ms em concorrência 1 | [9](docs/adr/0009-sem-cache-de-resposta.md) |
| Pirâmide de testes com dublês em memória, Postgres real no Testcontainers e paridade com o legado | o risco principal é divergir do legado sem perceber, e o teto de SQL só é visível com banco real | 597 testes na API, 142 no front, 253 na paridade | [10](docs/adr/0010-piramide-de-testes-e-paridade-com-o-legado.md) |
| Front em React + Vite + TanStack Query, roteamento por hook, CSS com tokens, nginx sem root como proxy; nenhuma regra de domínio no navegador | cinco telas de leitura não pedem framework com servidor, o proxy dispensa CORS, e regra calculada em dois lugares diverge, como o semáforo do legado | 12 arquivos, 142 testes | [11](docs/adr/0011-front-react-vite-e-proxy-nginx.md) |
| Listas por páginas anterior/próxima sobre o cursor da API, com a página na URL e a pilha de cursores no histórico | sem total nem salto na API, "Página N" sem "de M" é o que se pode afirmar, e a URL reabre a mesma página ao recarregar ou compartilhar | 16 testes de tela, 21 da lógica de página e 11 de histórico, inclusive link colado, voltar do navegador e foco | [11](docs/adr/0011-front-react-vite-e-proxy-nginx.md), [3](docs/adr/0003-contrato-do-legado-campos-aditivos-e-paginacao.md) |
| "Anterior", filtro e itens por página empilham entrada no histórico (`pushState`) em vez de chamar `history.back()` ou substituir; só a digitação no campo Planta substitui | o histórico do navegador registra cada página visitada e cada filtro aplicado, e Voltar desfaz o último movimento, seja ele qual for | testes de voltar do navegador depois de paginar e de trocar o nível | [11](docs/adr/0011-front-react-vite-e-proxy-nginx.md) |
| Identidade Cadência e sistema "cor é sinal": grafite sobre papel, cor só em estado, fontes auto-hospedadas, desenhos em SVG | quem lê a tela a três metros precisa achar o desvio, e com tudo colorido o desvio some no normal | contraste ≥ 4,5:1 em todo texto nos dois temas, sem rolagem horizontal em 390 px, CSP sem exceção | [12](docs/adr/0012-identidade-visual-e-sistema-de-design.md) |

Resultado, em concorrência 1 (p50 em ms, legado → API): reuniões 398,1 → 3,3;
dashboard 627,0 → 3,2; PIAPs 330,4 → 3,5; escalonamentos 140,1 → 2,8; resumo
179,6 → 3,6. Em concorrência 20, o legado vai de 1 094,9 a 4 997,7 ms de p50 e
a API de 21,0 a 45,3 ms. Nenhum erro nos dois serviços. As limitações do método
estão no fim do [`resultado.md`](docs/benchmark/resultado.md#limitações-de-método).

---

## 3. Trade-offs

**Prisma com metade das consultas em SQL.** O ORM ficou com o schema, as
migrations, os tipos e as consultas simples; o SQL ficou com top-N por grupo,
CTE recursiva, `DISTINCT ON` e os blocos do resumo, onde o `include` emitiria um
comando por relação. O tipo de uma consulta crua é declarado à mão e quem o
confere é o teste de integração, não o compilador. É o custo de ter as duas
coisas; a alternativa (`pg` puro) trocaria isso por mais código manual em todas
as consultas ([ADR 2](docs/adr/0002-prisma-como-acesso-a-dados.md)).

**Comandos em paralelo em vez de uma consulta única.** O resumo faz 8 comandos
(7 sem PIAP), em 6 blocos que rodam em paralelo. Uma consulta única com `json_agg` faria 1, ao custo de
mover formato e regras para SQL. Não foi medida; o gargalo medido do resumo sob
carga é CPU do Postgres, não o número de idas. Os 6 comandos em paralelo usam
até 6 das 10 conexões do pool por requisição de resumo; com 20 resumos
simultâneos o pool esgota e as requisições esperam conexão. Foi medido: a
mesma carga com `DATABASE_POOL_MAX` 10 e 30 deu p50 de 32 a 44 ms nas duas,
sem vantagem para o pool maior, porque quem satura é a CPU do banco. Fazer em
série trocaria a espera por pool pela soma das latências de 6 idas, sempre,
mesmo sem carga. O experimento de pool foi manual (duas instâncias extras da
API, não scriptado), e está como limitação no
[`resultado.md`](docs/benchmark/resultado.md).

**Correção em vez de paridade total.** Quatro comportamentos do legado foram
mudados de propósito (seção 4). Cada um é uma divergência declarada, com
motivo, na suíte de paridade: um consumidor que dependa deles sabe exatamente o
que mudou.

**Keyset em vez de `offset`.** O custo da página não cresce com a posição e
inserções não deslocam itens; em troca, não há salto para uma página
arbitrária, só "próxima".

**Índices de expressão fora do schema do Prisma.** `piap(UPPER(status), id)` mora
só na migration. Quem ler apenas o `schema.prisma` não o vê; o teste do
migrador confere a lista exata de índices e falha se ele sumir
([ADR 5](docs/adr/0005-indices-guiados-pelos-planos-de-execucao.md)).

**Direção do indicador derivada do nome.** A tabela não tem coluna de direção e
não pode ganhar uma enquanto o legado usar o banco. A regra está num conjunto,
num lugar só, e um indicador novo em que maior é melhor precisa entrar nele.

---

## 4. Correções de comportamento declaradas

Onde a API deliberadamente não segue o legado. Todas são divergências
declaradas em `api/test/paridade/divergencias-declaradas.ts`, e a última
execução da paridade contou os casos atingidos. As que nenhuma requisição
consegue provocar nos dois serviços ficam numa lista à parte
(`DIVERGENCIAS_SEM_CASO_COMPARAVEL`), impressa no relatório da paridade.

| Comportamento | Legado | API | Casos na paridade |
|---|---|---|---:|
| Semáforo do OEE no resumo | OEE entre 75 e 85 sai VERDE | sai AMARELO, a mesma regra do dashboard | 10 |
| `/health` | devolve `servico: "cr-digital-legado"`, `ultimaRequisicaoEm` e `consultasAcumuladas`, que vêm de estado global; em falha, `detalhe` com o erro do banco | `{status, servico, banco}`, com `servico: "cr-digital"`; em falha, 500 com `banco: "offline"` e sem detalhe, para não vazar a string de conexão | 1 |
| Ids grandes | planta acima de INT4 no dashboard: 500 com a mensagem da exceção; id com 16 dígitos ou mais: 404 no resumo, lista vazia no filtro de reuniões | 400. Ids acima de 2^53 não cabem num `number` sem perda, e planta acima de INT4 não existe na coluna | 4 |
| Caminho malformado | separa o caminho por `/` e aceita segmento vazio ou extra (`/api/reunioes//resumo`, `/api/dashboard/1/extra`) | 404 de rota | 4 |
| URL com escape percentual inválido (`/api/%zz`) | o `HttpListener` reescreve o caminho: 404 de rota (`/api/%zz`) ou 400 do parâmetro (`/api/reunioes/%zz/resumo`) | 400 `{"erro": "URL inválida", "caminho": ...}` para qualquer rota, pelo `frameworkErrors` do Fastify; antes saía o envelope do Fastify (`FST_ERR_BAD_URL`), fora do contrato | 2 |
| Decimal em texto (`override_valor`, `meta_indicador.valor`) | `double.TryParse` com `NumberStyles.Any` e cultura invariante (`MotorIndicadoresLegado.cs:844-858`, `GerenciadorCrDigital.cs:1216-1234`): `"1,5"` vira 15 (vírgula é milhar), `"1e2"` vira 100, `"(5)"` e `"5-"` viram -5, `"Infinity"` é aceito | vírgula ou ponto como separador decimal; o resto é ausente (cai no `real` ou na meta do indicador). O `Replace(",", ".")` do legado mostra que a intenção era ler vírgula como decimal, e 15 para `"1,5"` seria um valor absurdo num indicador em % | 0 (a massa só tem ponto: 5 027 overrides e 64 000 metas, nenhum com outro caractere) |
| `status` com letra que muda de tamanho na caixa alta (`?status=aß`) | `ToUpperInvariant` mantém o `ß`, e a regex `[A-Z0-9_]` recusa: 400 | `toUpperCase` do JavaScript gera `ASS`, que passa na regex: 200 com lista vazia. Mantido: nenhum status real tem essas letras, e a resposta continua vazia | 1 |
| 500 | mensagem por rota e `detalhe` com o texto da exceção | `{"erro": "Erro interno"}`, sem detalhe; a exceção vai para o log da API | sem caso comparável: não há requisição que faça os dois falharem |

Mudanças que não alteram nenhuma resposta com os dados do enunciado, mas
mudam o comportamento definido:

- **Ordenação explícita onde o legado não ordena.** As oito medições por dia e
  a meta do dia passam a ser as de menor `id`. No legado, o `LIMIT 8` sem
  `ORDER BY` (`MotorIndicadoresLegado.cs:245-249`) pega as primeiras pela ordem
  física; com a massa recém-carregada ela coincide com a de `id`, e por isso a
  paridade passa. O `LIMIT 8` em si trunca: 2 982 pares planta-dia têm mais de
  8 medições (até 51). Ficou por fidelidade ao contrato; está declarado como
  divergência sem caso comparável.
  Além disso, as listas do resumo saem por
  `id` (participantes por pessoa, pilares por pilar); os cinco comentários por
  PIAP desempatam `criado_em` igual por `id`. No legado essa escolha dependia
  do plano. A paridade compara as listas do resumo pela identidade dos itens.
- **`profundidade_cadeia` é 1 quando não há anterior.** O legado só calcula a
  profundidade quando existe anterior (começa em 2) e a guarda em memória; sem
  anterior não há valor. A API devolve 1, o próprio elo.
- **`saude_operacional` é `null` com a janela vazia.** O legado não avalia a
  saúde sem snapshot. A API devolve o campo sempre, nulo nesse caso.

---

## 5. Comportamentos mantidos de propósito

Coisas que parecem erro e ficaram como o legado as faz, porque mudá-las seria
mudar regra de negócio sem pedido e sem dado que mostre o problema:

- **Arredondamento meio-para-par** nas médias da saúde da planta, como o
  `Math.Round` do .NET (`MotorIndicadoresLegado.cs:576-579`).
- **Comparação por substring sem normalizar acento.** Líder presente é papel
  que contém `LIDER`, `COORD` ou `FACILIT` (`GerenciadorCrDigital.cs:273`);
  impacto grave contém `PARADA`, `SEGURAN` ou `CRITIC`
  (`ProcessadorOcorrenciasRotina.cs:652`). "Líder" e "crítica", com acento,
  não casam. Os dados do enunciado não têm essas grafias.
- **Destino nulo conta como N2** no nível máximo atingido pela prioridade do
  PIAP (`ProcessadorOcorrenciasRotina.cs:274`).
- **A tendência pelo OEE compara com o snapshot anterior da lista.** Quando o
  `kpi_json` não é JSON válido, a tendência sai da variação do OEE (±0,5)
  contra o item anterior da lista, que está em ordem de período decrescente:
  ou seja, contra um período mais recente, não mais antigo.
- **`total` é o tamanho da página**, não o total de registros.
- **`dias` fora de 1 a 30 cai no padrão** (10) em vez de dar 400; `top3` com
  valor desconhecido é ignorado.
- **Método diferente de GET responde 405**, como o legado (`Program.cs:265-273`),
  que recusa tudo que não é GET; isso inclui `HEAD`, que a API não expõe
  (`exposeHeadRoutes: false`).
- **Id de reunião acima de INT4 no resumo dá 404**, como no legado: a coluna é
  `BIGSERIAL`, o id é válido e só não existe. O 400 por id grande vale para a
  planta do dashboard (coluna `SERIAL`) e para ids acima de 2^53, como na tabela
  de correções acima.

---

## 6. Deixado de fora, e por quê

- **Regras do legado que nenhuma rota usa.** `ObterDescricaoNivelOperacional`
  (`GerenciadorCrDigital.cs:1033`), `EhDiaUtilIndustrial` (`:1045`),
  `BuscarPessoaSimples` (`:1077`), `MontarResumoTextualRapidoReuniao` (`:1103`),
  `CalcularAcumuladoPonderadoPeriodo` (`MotorIndicadoresLegado.cs:690`) e
  `DeterminarSinalTendenciaSerie` (`:746`) não são chamadas em lugar nenhum do
  legado. Código sem rota não entra.
- **O alerta de planta crítica do dashboard.** `ContarPiapsAbertosPlantaNoDia`
  (`ProcessadorOcorrenciasRotina.cs:92`) roda uma consulta a mais para cada um
  dos três primeiros snapshots e só escreve uma linha num log em memória
  (`MotorIndicadoresLegado.cs:383-404`). Não chega à resposta.
- **Logs, caches e contadores em memória** (`HistoricoEventosMemoria`,
  `LogsConsolidacaoTurno`, `HistoricoAlertasKpi`, `FilaTrilhaEscalonamentosMemoria`
  e os demais). O que deles é útil virou métrica no `/metrics`.
- **Cache de resposta e Redis** ([ADR 9](docs/adr/0009-sem-cache-de-resposta.md)).
- **Autenticação e autorização.** O legado não tem, o enunciado não pede, e as
  rotas são de leitura de dados fictícios. Num ambiente real seria o primeiro
  item da lista abaixo.
- **Escrita.** O enunciado define só rotas de consulta.

---

## 7. O que eu faria com mais tempo

1. **Benchmark em máquina separada** do cliente, com Postgres fora da VM
   compartilhada, para ter números de capacidade, não só de comparação.
2. **Alertas no Prometheus** para p95 por rota e para média de comandos SQL
   acima do teto do teste de integração.
3. **Coluna de direção em `indicador`** quando o legado sair do banco.
4. **Autenticação** na API e no front.

---

## Pendências conhecidas

- **O resumo é a rota que menos ganha no benchmark.** Em concorrência 20,
  27,6× em req/s, contra 53,4× a 148,2× das listas. É a rota com mais comandos
  na API (7,4 em média, 8 com PIAP) e uma das que tinham menos no legado
  (27,3), então a razão é a menor; e sob carga só de resumos o gargalo foi CPU do Postgres (cerca de
  170%) e não o pool, que com 10 e 30 conexões deu p50 de 32 a 44 ms. O
  detalhe está em [`resultado.md`](docs/benchmark/resultado.md#leitura).
- **Os números de concorrência 20 são de uma VM de 4 CPUs** onde rodam
  Postgres, legado e API ao mesmo tempo, com o cliente no host. Servem para
  comparar os dois serviços, não como capacidade absoluta.
- **Campos que faltam na API para o front não ter nenhuma opção fixa.** O
  front só exibe o que a API calcula, mas ainda guarda em
  `web/src/lib/opcoes-de-filtro.ts` as listas que a API não expõe. Fechariam a
  lacuna, todos como acréscimos ao contrato:
  - a lista de status de PIAP e a de turnos com os horários (hoje `A`, `B` e
    `C` com manhã, tarde e noite escritos no front);
  - a janela `dias` efetivamente aplicada no dashboard, para a tela dizer
    qual janela a API usou quando o valor pedido cai no padrão;
  - meta e semáforo por campo do snapshot (`delay`, `speed_loss`, `waste`,
    `oee`), para o mostrador do KPI ter referência sem o front escolher uma medição;
  - as medições agrupadas por dia, uma vez cada, em vez das 8 primeiras do dia
    repetidas em cada snapshot do mesmo dia, como o legado devolve (hoje o
    front agrupa por `periodo` e mostra a primeira ocorrência);
  - o tempo esperado por nível que decide o `status_tempo`, para o cronômetro
    poder mostrar o previsto ao lado do tempo (hoje ele mostra só o tempo e o
    estado; a régua fixa de 60 minutos saiu porque sugeria uma meta que o front
    não conhece);
  - um total de registros por filtro, se um dia for pedido, para a paginação
    dizer "de M" (hoje ela diz só "Página N" e a faixa de itens quando a sabe);
  - uma rota de plantas, para o seletor oferecer nomes em vez do número com
    passo (hoje o nome aparece só depois que a resposta o traz).
- **Nenhum job do CI rodou em remoto.** O repositório não tem remoto
  configurado. Os quatro jobs (commitlint no intervalo do push ou do PR; lint,
  build e testes da API; lint, testes e build do front; build das imagens,
  `up --wait` com o perfil `legado`, as rotas pela API e pelo nginx e a suíte
  de paridade) foram validados pelo `actionlint` 1.7.7 e tiveram os passos
  executados localmente, mas não no runner do GitHub.
