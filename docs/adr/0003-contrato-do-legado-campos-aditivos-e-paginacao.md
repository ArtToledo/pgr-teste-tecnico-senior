# 3. Contrato do legado preservado, campos aditivos e paginação por keyset

Status: aceita

## Contexto

A API nova substitui o legado para os mesmos consumidores. O enunciado define
as rotas pelo comportamento do legado e não há outra especificação de formato:
o JSON que ele devolve é o contrato.

Ao mesmo tempo, o legado calcula regras de negócio e joga o resultado fora (vai
para um dicionário estático em memória ou para um log): status de tempo da
reunião, líderes presentes, termômetro de ocorrências, prioridade do PIAP, tipo
de movimento e profundidade da cadeia de escalonamento, saúde operacional da
planta, presentes, ausentes e pilar mais demorado do resumo. E as listas têm um
limite fixo (12, 15) sem forma de pedir a página seguinte.

## Decisão

**Os campos do legado saem com o mesmo nome, tipo, valor e ordem.** `snake_case`,
`DATE` como `yyyy-MM-dd` e `TIMESTAMP` como `yyyy-MM-dd HH:mm:ss` pelos getters
UTC (as colunas não têm fuso), nulo como `""` onde o legado faz isso, ids
`BIGINT` convertidos para `number`. `tempo_ms` e `consultas_sql` continuam em
toda resposta, agora medidos ([ADR 4](0004-numero-fixo-de-comandos-sql-por-rota.md)).
A suíte de paridade confere isso em 224 requisições, e a paginação
emendando as páginas da API pelo cursor contra a única página do legado
([ADR 10](0010-piramide-de-testes-e-paridade-com-o-legado.md)).

**Campo novo é sempre aditivo e vem depois dos do legado.** Nada some, nada
muda de tipo. Os aditivos são as regras que o legado calculava e descartava,
agora no domínio e testadas:

| Rota | Campos aditivos | Regra de origem no legado |
|---|---|---|
| `GET /api/reunioes` | `status_tempo`, `total_lideres_presentes`, `total_top3`, `total_planos_vermelhos`, `nivel_alerta`; `proximo_cursor` na raiz | `GerenciadorCrDigital.cs:253-370`, `ProcessadorOcorrenciasRotina.cs:58-90` |
| `GET /api/dashboard/:plantaId` | `saude_operacional` na raiz | `MotorIndicadoresLegado.cs:529-687` |
| `GET /api/piaps` | `prioridade`; `proximo_cursor` | `ProcessadorOcorrenciasRotina.cs:600-672` |
| `GET /api/escalonamentos` | `tipo_movimento`, `profundidade_cadeia`; `proximo_cursor` | `GerenciadorCrDigital.cs:976-1016`, `ProcessadorOcorrenciasRotina.cs:495-553` |
| `GET /api/reunioes/:id/resumo` | `presentes`, `ausentes`, `pilar_mais_demorado`; `meta` e `tipo_periodo` em cada indicador | `GerenciadorCrDigital.cs:536-630`; a meta é pedida em `docs/use-cases.md`, seção 3.6 |

**Paginação por keyset em `id`, aditiva.** `limite` vai de 1 a 100, com o
limite fixo do legado como padrão (reuniões 12, PIAPs 12, escalonamentos 15).
`cursor` é o último `id` visto. O adaptador busca `limite + 1` linhas com
`id > cursor ORDER BY id`: a linha a mais diz se há próxima página sem uma
consulta de contagem. `proximo_cursor` é o `id` do último item, ou `null` no
fim. `total` continua sendo o tamanho da página, como no legado.

**Erro sai no formato do legado**, `{ "erro": "...", ...detalhes }`: 400 e 404
vêm de erros de domínio com os detalhes do legado (`valor_recebido`,
`valores_aceitos`); o filtro global cuida de 404 de rota (com `caminho`), 405
para qualquer método diferente de `GET` (com `metodo_recebido`) e 500.

**Leitura de parâmetros com a semântica do legado**: valor em branco é ausente;
parâmetro repetido é unido por vírgula (e então recusado, se o legado recusa);
`dias` fora de 1 a 30 cai no padrão em vez de dar erro; `top3` com valor
desconhecido é ignorado.

## Consequências

- Um cliente do legado aponta para a API nova sem mudança. O front deste
  repositório foi escrito contra o legado e passou a exigir os aditivos depois,
  quando a API nova os garantiu.
- Keyset em `id` não pula nem repete item quando linhas são inseridas entre
  uma página e outra, e o banco não lê as linhas das páginas anteriores: o
  `id > cursor` entra no índice. Os planos com cursor no fim da tabela estão em
  [`planos.md`](../benchmark/planos.md). Em troca, não há "ir para a página 40":
  só a próxima.
- O front pagina com o que o contrato oferece: "Anterior" e "Próxima", com
  "Página N" sem "de M" e a faixa de itens só quando ela é conhecida. A página
  atual vai para a URL (limite, número e cursor), e a pilha de cursores das
  páginas já vistas fica no histórico do navegador, porque o keyset só anda
  para a frente: voltar exige lembrar por onde se passou
  ([ADR 11](0011-front-react-vite-e-proxy-nginx.md)).
- A ordem é sempre `id ASC`, que é a do legado nas três listas. Uma ordenação
  diferente por cliente exigiria cursor composto.
- As correções de comportamento, onde a API deliberadamente não segue o legado,
  estão listadas no [`DECISOES.md`](../../DECISOES.md#4-correções-de-comportamento-declaradas),
  cada uma com uma divergência declarada na suíte de paridade.

## Alternativas descartadas

**Total com `COUNT` e salto de página com `OFFSET`, para o front ter páginas
numeradas.** Daria "Página 3 de 40" e o salto para qualquer página. Custaria um
`COUNT(*)` a mais por requisição, mudaria o significado de `total` (que no
legado é o tamanho da página) ou exigiria um campo novo, e traria de volta o
custo que cresce com o deslocamento e o item que pula ou repete quando uma linha
entra entre duas páginas. O uso real das listas é ler o turno do começo e
avançar; quem procura um item específico usa os filtros.

**Contrato novo, versionado (`/v2`).** Permitiria limpar nomes e tipos. Obrigaria
todo consumidor a migrar junto, que é justamente o que uma substituição de
serviço quer evitar, e não haveria como provar equivalência campo a campo.

**Paginação por `offset`.** Mais simples de explicar, mas o custo cresce com o
deslocamento (o banco lê e descarta as linhas anteriores) e uma inserção entre
duas páginas desloca os itens. O legado já ordena por `id`, então o keyset não
muda a ordem que o consumidor vê.

**Devolver o total de registros.** `total` no legado é o tamanho da página;
mudar o significado quebraria o contrato, e um `COUNT(*)` por requisição é uma
consulta a mais sem pedido de ninguém.

**Deixar as regras calculadas de fora.** Seria a substituição mínima. Mas elas
são regras de negócio do enunciado (`docs/use-cases.md`), o legado já pagava o
custo de calculá-las, e expô-las como campo aditivo não quebra ninguém.
