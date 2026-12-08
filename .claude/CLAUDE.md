# Convenções deste repositório

Modernização do CR Digital: API de leitura em NestJS 12 + Fastify, PostgreSQL
com Prisma 7, front em React. O legado em `legado/` é a fonte da verdade do
contrato; `legado/`, `sql/` e `scripts/` são material do enunciado e não se
alteram.

## A regra que vale mais que as outras

Nada entra sem ser lido e sem ser defensável numa conversa. Se uma decisão não
consegue ser explicada em duas frases, ela não está pronta — está adiada. Código
que nenhuma rota usa não entra, mesmo que o legado o tenha.

## Contrato

- Campos em `snake_case`, com os nomes e a ordem que o legado devolve. Campo novo
  é sempre aditivo e vai depois dos do legado: nada some nem muda de tipo.
- `DATE` sai `yyyy-MM-dd` e `TIMESTAMP` sai `yyyy-MM-dd HH:mm:ss`, pelos getters
  UTC (`formatarData` e `formatarDataHora` em `@/shared/domain`). Nulo vira `""`
  onde o legado faz isso.
- Ids `BIGINT` chegam do Prisma como `bigint`; o presenter converte para
  `number` antes de serializar.
- Erro sai como `{ "erro": "...", ...detalhes }`. 400 e 404 vêm de erros de
  domínio (`ErroDeValidacao`, `ErroDeRecursoInexistente`, `ErroDeParametroInvalido`);
  o filtro global cuida de 404 de rota, 405 de método e 500 sem mensagem interna.
- `tempo_ms` e `consultas_sql` são medidos, não estimados: o caso de uso lê a
  porta `MEDIDOR_DA_REQUISICAO` depois da última consulta.

## Camadas

```
domain/          regras puras, value objects, erros. Sem Nest, sem Prisma,
                 sem pg, sem Fastify, sem application/ nem infrastructure/.
application/     casos de uso (um por classe, método `execute`), portas de
                 consulta, presenters. Sem Prisma, sem infrastructure/.
infrastructure/  controllers, adaptadores Prisma, módulo Nest.
```

A dependência aponta sempre para dentro. Porta é uma `interface` com um token
`Symbol` declarado ao lado dela, no mesmo arquivo. Cada caso de uso tem a sua
porta de consulta, que devolve os dados crus já agrupados; o domínio aplica as
regras.

Um módulo não chama repositório de outro: cada adaptador lê as tabelas de que
precisa. Regra compartilhada é importada do módulo dono pelo barrel de
`domain/` (`NivelHierarquico` é de reuniões; semáforo, meta e decimal textual
são de indicadores).

### A fronteira é verificada, não combinada

`no-restricted-imports` em `api/eslint.config.mjs` derruba o lint quando a
camada importa o que não deveria, com uma mensagem que diz onde o código
deveria morar.

| Camada | Não pode importar |
|---|---|
| `domain/` | Nest, Joi, rxjs, Prisma, `@/generated`, pg, Fastify, `@/shared/application`, `application/`, `infrastructure/`, `@/shared/{prisma,http,exceptions,health,metrics}`, `@/config` |
| `application/` | Prisma, `@/generated`, pg, Fastify, `infrastructure/`, `@/shared/{prisma,http,exceptions,health,metrics}`, `@/config` |

## O que já existe em `shared/` e como se usa

| Peça | Onde | Para quê |
|---|---|---|
| `ErroDeDominio` e subclasses | `@/shared/domain` | erro com `httpStatus` e `detalhes` que vão para a raiz do JSON |
| `formatarData`, `formatarDataHora` | `@/shared/domain` | datas no formato do legado |
| `lerTextoInformado`, `lerIdentificador`, `lerIdentificadorOpcional`, `lerInteiroTolerante` | `@/shared/application` | leitura de query e path com a semântica do legado (branco é ausente; repetido é unido por vírgula) |
| `ErroDeParametroInvalido` | `@/shared/application` | 400 com mensagem e detalhes do legado |
| `lerPaginacao`, `linhasABuscar`, `montarPagina`, `respostaPaginada` | `@/shared/application` | `limite` (1 a 100), `cursor` (último id), `proximo_cursor` |
| `MEDIDOR_DA_REQUISICAO` | `@/shared/application` | `tempo_ms` e `consultas_sql` da requisição |
| `PrismaService` | `@/shared/prisma` | cliente com o pool que conta cada comando SQL |
| `MetricsService` | `@/shared/metrics` | `/metrics`: histogramas de duração e de comandos SQL por rota, coletados por hook `onResponse` |

## Banco

- `api/prisma/schema.prisma` é fiel a `sql/schema.sql`: nenhuma coluna ou tipo
  muda, porque o legado roda no mesmo banco. `0_init` é o schema do enunciado;
  índice novo entra em migration própria, gerada por `prisma migrate diff`.
- `npm run migrate:deploy` (ou `node dist/scripts/migrar.js`) marca `0_init`
  como aplicada quando o banco já foi carregado pelos scripts do enunciado.
- Onde o ORM não expressa a consulta (top-N por grupo, cadeia recursiva), usa-se
  `$queryRaw` parametrizado, isolado no adaptador. Nunca SQL concatenado.
- Agregação vai para o banco, não para a memória. Número de consultas por rota é
  fixo e tem teto num teste de integração.

## Nomes

- Domínio e casos de uso em português. Arquivos com sufixo do artefato:
  `*.use-case.ts`, `*.port.ts`, `*.presenter.ts`, `*.prisma-adapter.ts`,
  `*.controller.ts`, `*.spec.ts`.
- O mesmo padrão nos três módulos, com o dashboard como exemplo:

  | Artefato | Arquivo | Nome |
  |---|---|---|
  | caso de uso | `application/consultar-dashboard-da-planta.use-case.ts` | `ConsultarDashboardDaPlantaUseCase`, recebe `ParametrosDoDashboard` |
  | porta | `application/consulta-do-dashboard.port.ts` | `ConsultaDoDashboardPort` e o token `CONSULTA_DO_DASHBOARD` |
  | adaptador | `infrastructure/consulta-do-dashboard.prisma-adapter.ts` | `ConsultaDoDashboardPrisma` |
  | 404 | `domain/erro-de-planta-inexistente.ts` | `ErroDePlantaInexistente` |
  | teste de caso de uso ou adaptador | nome do arquivo testado + `.spec.ts` | `consulta-do-dashboard.prisma-adapter.spec.ts` |

- O caso de uso chama o presenter e devolve o JSON pronto; o controller só
  repassa os parâmetros da requisição.
- Import da mesma pasta é relativo (`./arquivo`); de qualquer outra pasta, pelo
  alias (`@/modules/<módulo>/<camada>`, `@/shared/...`). `../` não se usa. O
  arquivo `*.module.ts` importa as próprias camadas por `./application` e
  `./infrastructure`.
- Barrel `index.ts` por pasta.
- Colunas em `snake_case`, propriedades em `camelCase`.
- Testes em português, sem acento no código-fonte (texto de usuário e
  documentação usam acento normalmente).

## Comentários

O código não leva comentário. Nome de classe, de método e de teste carregam a
intenção; a razão de uma decisão mora no ADR e no `DECISOES.md`, onde é lida
inteira. Sobrevivem só diretivas de ferramenta, como `eslint-disable-next-line`.

## Testes

TDD por fatia: um commit `test(escopo)` vermelho, depois um `feat(escopo)`
verde. O commit vermelho traz o teste e a assinatura que ele chama, com corpo
que lança erro, para o type-check do `pre-commit` passar.

| Nível | O que usa | Onde |
|---|---|---|
| unit/domain | nada | `test/unit/<modulo>/domain` |
| unit/application | dublês em memória, **não mocks** | `test/unit/<modulo>/application` |
| integração | Postgres real (Testcontainers) | `test/integration/<modulo>` |
| e2e | API inteira por `app.inject` | `test/e2e/<modulo>` |
| paridade | legado e API no ar no mesmo banco (`docker compose --profile legado up -d --wait`) | `test/paridade`, `npm run test:paridade`, fora do `npm test` |

Apoio pronto para usar:

- `test/integration/support/banco.ts`: `abrirBancoDeTeste()`, `limparBanco()`,
  `contarComandosSql(contexto, tarefa)` e `fecharBancoDeTeste()`.
- `test/builders/massa-de-teste.ts`: `MassaDeTeste` cria cada tabela com padrões
  determinísticos; `indicadoresDoLegado()` e `pilaresDoLegado()` semeiam as
  tabelas de referência com os valores do enunciado.
- `test/e2e/support/app.ts`: `iniciarApp()` sobe o `AppModule` real com
  Fastify, sem porta aberta.
- `test/fakes/medidor-fixo.ts`: medidor determinístico para testes de aplicação.
- `test/paridade/divergencias-declaradas.ts`: toda diferença aceita entre legado
  e API, com o motivo. Divergência fora da lista derruba a paridade.

Todo teste de borda tem nome que diz a borda: "no limite e um acima",
"exatamente 0,5 acima do anterior".

Os testes rodam com `--experimental-vm-modules` (já embutido nos scripts) porque
o Nest 12 é só ESM e o Jest o carrega por `require(esm)`. Precisa de Node 24.15+
(o mínimo que o `@nestjs/schematics` declara) e Docker.

## Commits

Conventional Commits em português, validados por `commitlint` (escopos em
`commitlint.config.js`). O corpo explica **a decisão**, não o diff.

O `pre-commit` roda `npm run lint` da API (ESLint, `tsc` e Prettier) só quando
há arquivo de `api/` no stage. Os testes ficam no `npm test` e no CI, para não
impedir o commit vermelho de um ciclo de TDD.

Decisão de arquitetura nova vira um ADR em `docs/adr/`, com as alternativas
descartadas e o motivo.
