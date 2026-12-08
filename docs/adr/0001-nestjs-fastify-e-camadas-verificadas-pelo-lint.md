# 1. NestJS 12 + Fastify, com camadas verificadas pelo lint

Status: aceita

## Contexto

O enunciado deixa a escolha entre .NET 10 e Node.js com TypeScript. O legado
mistura tudo em três classes de 774 a 1 301 linhas: roteamento, SQL, regra de
negócio, cache em memória e formatação de resposta no mesmo método. Duas regras
de semáforo divergiram justamente porque cada arquivo tinha a sua cópia
([ADR 6](0006-regra-unica-de-semaforo.md)).

O serviço novo é só de leitura, com cinco rotas, e cada rota tem regras de
negócio que o legado calcula e descarta (prioridade do PIAP, saúde da planta,
status de tempo). Essas regras precisam ser testáveis sem banco e sem HTTP.

## Decisão

**Node.js 24 + TypeScript estrito, NestJS 12 sobre Fastify.** O Nest dá injeção
de dependência e módulos, que é o que permite trocar o adaptador Prisma por um
dublê em memória no teste de aplicação. O Fastify entra como adaptador HTTP: o
hook `onResponse` dele entrega a rota registrada (`/api/reunioes/:id/resumo`, e
não o caminho com o id), que é o rótulo das métricas
([ADR 8](0008-observabilidade-com-prometheus-e-grafana.md)).

**Três camadas por módulo**, com a dependência apontando para dentro:

| Camada | Contém | Não pode importar |
|---|---|---|
| `domain/` | regras puras, value objects, erros | Nest, Joi, rxjs, Prisma, `pg`, Fastify, `application/`, `infrastructure/` |
| `application/` | um caso de uso por classe (`execute`), a porta de consulta dele, presenter | Prisma, `pg`, Fastify, `infrastructure/`, `@/config` |
| `infrastructure/` | controller, adaptador Prisma, módulo Nest | — |

Cada caso de uso tem a sua porta de consulta, uma `interface` com o token
`Symbol` no mesmo arquivo, que devolve os dados crus já agrupados; o domínio
aplica as regras. Um módulo não chama o adaptador de outro: cada adaptador lê as
tabelas de que precisa. Regra compartilhada vem do barrel de `domain/` do módulo
dono (`NivelHierarquico` é de `reunioes`; semáforo e decimal textual são de
`indicadores`).

**A fronteira é verificada por `no-restricted-imports`** em
`api/eslint.config.mjs`, com uma mensagem por grupo que diz onde o código
deveria morar. O `pre-commit` roda `npm run lint` (ESLint, `tsc` e Prettier)
quando há arquivo de `api/` no stage, e o CI roda o mesmo lint.

**Nest 12 é só ESM.** A API continua compilando para CommonJS e o Node 24 carrega
o framework por `require(esm)`. No Jest isso exige `--experimental-vm-modules`,
que vai embutido em todos os scripts de teste. O requisito é Node 24.15 ou
superior: o `require(esm)` já vem no Node 24, e 24.15 é o mínimo que o
`@nestjs/schematics` e o `@angular-devkit/*` declaram no `engines`. TypeScript fica no 6.0, o último com a API em JS que o
`typescript-eslint` e o Nest CLI usam.

## Consequências

- O domínio inteiro roda em teste unitário sem nada: 19 suítes e 466 testes em
  cerca de 4 segundos.
- A aplicação pode importar Nest (os decorators `@Injectable` e `@Inject`). O
  acoplamento é o decorator, que não decide nada de negócio.
- O lint só enxerga o import escrito no arquivo. Um barrel que misturasse peça
  de domínio com peça de framework arrastaria o framework sem disparar nada; a
  separação de pastas continua sendo responsabilidade de quem escreve.
- `--experimental-vm-modules` é uma flag experimental do Node. Se o Jest ganhar
  suporte estável a ESM, ela sai dos scripts e nada mais muda.

## Alternativas descartadas

**.NET 10.** Seria a migração de menor distância do legado, mas o ganho
pretendido não vem da linguagem: vem de tirar o N+1, abrir pool e criar índice
([resultado](../benchmark/resultado.md)). Com TypeScript, API, front, testes de
paridade e benchmark ficam numa linguagem só.

**Express em vez de Fastify.** Funcionaria para cinco rotas de leitura. Não foi
medido um contra o outro; a escolha é pelo hook `onResponse` com a rota
registrada (`routeOptions.url`), que dá o rótulo de baixa cardinalidade para as
métricas sem código extra.

**Nest 11.** Evitaria a flag do Jest, mas já está na linha de manutenção. Entrar
num projeto novo numa versão que sai de suporte troca uma flag por uma migração
futura.

**Sem camadas, controller chamando Prisma.** Menos arquivos. Em troca, as regras
calculadas que hoje viram campos aditivos ficariam presas a uma consulta e só
seriam testáveis com banco, que é o estado do legado.
