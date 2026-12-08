# 10. Pirâmide de testes, Postgres real e paridade com o legado

Status: aceita

## Contexto

O enunciado exige testes unitários das regras centrais e do tratamento de erro,
e recomenda integração. Mas o risco principal desta entrega não é uma regra
errada isolada: é a API nova devolver, para alguma combinação de filtros, algo
diferente do legado sem que ninguém perceba. E o ganho de desempenho depende de
uma propriedade (número fixo de comandos SQL) que nenhum teste unitário
consegue ver.

## Decisão

**Quatro níveis na API, cada um com a sua pergunta**, mais a suíte do front:

| Nível | Pergunta | Usa | Medido |
|---|---|---|---|
| unitário de domínio | a regra está certa nas bordas? | nada | — |
| unitário de aplicação | a resposta é montada certa, e cada filtro inválido vira o 400 do legado? | dublês em memória das portas e um medidor fixo | — |
| integração | a consulta traz o que a porta promete, com o número de comandos dentro do teto? | Postgres 16 real (Testcontainers) | 7 suítes, 74 testes |
| e2e | a API inteira responde com o status, o formato de erro e a paginação certos? | `AppModule` real com Fastify, por `app.inject` | 7 suítes, 57 testes |
| front | as telas tratam carregamento, vazio, erro e paginação? | Vitest e Testing Library | 11 arquivos, 129 testes |

Os dois unitários somam 19 suítes e 466 testes. `npm test` roda unitário,
integração e e2e: 597 testes em 40 a 50 segundos, conforme a máquina.

**Dublês em memória, não mocks.** Cada porta tem uma implementação em
`test/fakes/` que guarda dados e devolve o que a porta promete. O teste de
aplicação diz "com estas reuniões, a resposta é esta", e não "o método X foi
chamado com Y". Um refactor do caso de uso que mantém o resultado não quebra o
teste.

**Banco real na integração e no e2e.** Um container `postgres:16-alpine` sobe
uma vez por execução, migrado pelo mesmo `migrarBanco` da imagem de produção.
A massa é pequena e determinística (`test/builders/massa-de-teste.ts`). É aqui
que mora o teto de comandos SQL por rota. Um SQLite em memória não teria
`LATERAL`, `DISTINCT ON`, CTE recursiva nem o plano do Postgres.

**Nome de teste de borda diz a borda.** "valor 85 fica VERDE", "valor 84.99
fica AMARELO", "aceita exatamente os limites 1 e 100", "com exatamente o
limite, nao ha proxima pagina". Os testes são escritos em português, sem acento
no código-fonte.

**Paridade com o legado como suíte própria** (`npm run test:paridade`). Com o
legado e a API no ar sobre o mesmo banco, 224 requisições determinísticas são
feitas aos dois: todas as plantas, níveis e turnos, filtros de status e `top3`,
pares de nível, 62 resumos espalhados pelos 20 mil ids, e os casos de 400, 404
e 405. O legado não pagina; a paginação é comparada emendando as páginas da
API pelo `proximo_cursor` (com `limite` 1, 5 e 100, em oito listagens) e
conferindo que elas repetem a única página do legado. O comparador exige que todo campo do legado exista na API com o mesmo
valor, tipo e posição, e só aceita campo novo depois dos do legado.
`tempo_ms` e `consultas_sql` ficam de fora. As listas do resumo que o legado
busca sem `ORDER BY` são comparadas pela identidade dos itens.

Toda divergência precisa estar declarada em
`test/paridade/divergencias-declaradas.ts`, com o motivo, a rota e o campo. O
relatório no fim da execução diz quantos casos cada uma atingiu. O que nenhuma
requisição consegue provocar nos dois serviços (o `LIMIT 8` sem `ORDER BY` dos
`kpis`, o 500) fica declarado numa lista à parte, impressa no mesmo relatório.

## Consequências

- A última execução teve 253 testes verdes (224 casos, 24 paginações e 5 do
  próprio comparador) e oito divergências declaradas: semáforo do OEE no
  resumo (10 casos), `/health` enxuto (1), ids gigantes (4), caminho malformado
  (4), URL com escape inválido (2), `status` com `ß` (1) e as duas leituras de
  decimal em texto (0: a massa só tem ponto).
- A paridade fica fora do `npm test` porque exige os dois serviços no ar. O job
  `compose` do CI sobe o perfil `legado` e a executa.
- TDD por fatia: no histórico, regras de domínio, casos de uso, adaptadores e
  rotas entram como um commit `test(...)` vermelho seguido de um `feat(...)`
  verde.
- Integração e e2e precisam de Docker. Sem Docker, só `npm run test:unit`
  roda.

## Alternativas descartadas

**Mocks (`jest.fn`) no lugar dos dublês.** Mais rápidos de escrever. Testam a
conversa entre objetos, não o resultado, e quebram a cada mudança de
implementação.

**Testar adaptadores com o banco do Compose.** Mais rápido de montar, mas os
testes passariam a depender da massa de 20 mil reuniões e de quem mais estiver
usando o banco. Com o Testcontainers, cada execução começa do zero e conhece
os dados que criou.

**Snapshot das respostas do legado gravado em arquivo.** Dispensaria o legado
no ar, mas congelaria a massa e o legado num momento. Comparar ao vivo no mesmo
banco pega também a divergência que só aparece com outro dado.
