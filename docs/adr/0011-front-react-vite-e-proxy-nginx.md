# 11. Front em React + Vite, servido por nginx com proxy para a API

Status: aceita

## Contexto

O enunciado pede interface para candidatos fullstack: telas que consumam as
rotas. São cinco telas de leitura (reuniões, resumo de reunião, dashboard da
planta, PIAPs, escalonamentos), três delas com paginação, filtros que precisam
sobreviver a um recarregar de página, e nenhum formulário de escrita.

O front foi escrito contra o legado, antes de a API nova existir, e depois
apontado para ela.

## Decisão

**React 18 + Vite + TypeScript estrito**, sem framework de aplicação por cima.
O build é estático e o nginx o serve.

**TanStack Query para o estado do servidor.** As três listas usam
`useInfiniteQuery` com `proximo_cursor` como próximo parâmetro, então "carregar
mais" é a paginação por keyset da API
([ADR 3](0003-contrato-do-legado-campos-aditivos-e-paginacao.md)). Respostas
ficam frescas por 30 segundos, sem refetch ao voltar o foco para a janela, e
erro 4xx não é tentado de novo (só falha de rede ou 5xx, uma vez). Trocar de
filtro mantém a página anterior na tela até a nova chegar.

**Roteamento por um hook próprio**, `useSyncExternalStore` sobre
`pushState`/`popstate`, com duas funções puras (`lerRota` e `enderecoDe`) cuja
ida e volta é testada. Tela e filtros ficam na URL. Filtro inválido digitado na
barra de endereço é descartado na leitura, com as mesmas regras do legado, em
vez de virar um 400.

**CSS com tokens**, em variáveis CSS com `light-dark()`, para tema claro e
escuro, com escolha guardada pelo usuário. Semáforo e estados nunca dependem só
de cor: cada selo tem texto e uma forma distinta. O gráfico do dashboard é SVG
feito à mão em pequenos múltiplos, um por KPI, porque OEE (perto de 80%) e as
perdas (perto de 5%) não cabem num eixo só.

Toda tela tem estado de carregamento, vazio e erro com a mensagem `erro` da
API, e mostra `tempo_ms` e `consultas_sql` da resposta.

**nginx como proxy, em vez de CORS.** O nginx serve o build e encaminha `/api/`
para `http://api:3000`, preservando o prefixo. O front sempre chama `/api` na
mesma origem; nenhum endereço de API vai embutido no build. Em desenvolvimento,
o Vite faz o mesmo proxy (`API_PROXY_TARGET`, padrão `http://localhost:3000`).
O nginx também responde `/health` para o healthcheck do Compose, entrega
`/assets/` com hash e cache imutável de um ano, e o `index.html` sem cache, com
fallback de SPA.

## Consequências

- A API não habilita CORS, e não precisa: nenhum navegador fala com ela em
  outra origem. Se um consumidor de outra origem aparecer, a decisão volta.
- O contrato tipado do front (`web/src/api/contrato.ts`) trata os campos
  aditivos e `proximo_cursor` como obrigatórios. Quando o front ainda rodava
  contra o legado, eles eram opcionais e o front recalculava pilar mais
  demorado e presença no navegador; com a API nova garantindo os campos, esse
  recálculo saiu, e a regra existe só na API.
- Vitest com Testing Library cobre formatação, rotas, a leitura dos dados do
  painel e as telas com estados de erro, vazio e paginação: 5 arquivos, 44
  testes.
- Sem rota de plantas na API, o filtro de planta é um campo numérico validado
  (inteiro a partir de 1). Planta inexistente mostra o 404 da própria API.

## Alternativas descartadas

**Next.js ou outro framework com servidor.** Renderização no servidor e
roteamento por arquivo não resolvem nada aqui: são cinco telas de leitura sem
SEO. Traria um processo Node a mais no Compose no lugar de um nginx estático.

**React Router.** Traria loaders, aninhamento e tipagem própria que nenhuma das
cinco telas planas usa. O hook com `useSyncExternalStore` tem algumas dezenas de
linhas e é testado por ida e volta.

**CORS na API e o front chamando `localhost:3000` direto.** Exige configurar
origem permitida por ambiente, embute o endereço no build e abre a API a
requisições de outra origem sem necessidade.

**Biblioteca de gráficos.** Os gráficos são linhas simples com linha de meta;
uma biblioteca resolveria o desenho, mas não a decisão de um eixo por KPI, e
aumentaria o pacote. O SVG à mão tem foco por teclado e descrição textual.
