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

**O front não reaplica regra de domínio.** Semáforo, meta, efetivo, tendência,
saúde, presença e prioridade chegam calculados pela API e são só exibidos. As
opções de cada filtro (níveis, turnos, status de PIAP, `top3` e as janelas do
dashboard) moram num arquivo só, `web/src/lib/opcoes-de-filtro.ts`, e são
apenas as escolhas oferecidas na tela: a validação de verdade continua na API,
que responde 400 ao que não aceita. Sem janela escolhida, o front não envia
`dias` e a API usa o padrão dela.

**Roteamento por um hook próprio**, `useSyncExternalStore` sobre
`pushState`/`popstate`, com duas funções puras (`lerRota` e `enderecoDe`) cuja
ida e volta é testada. Tela e filtros ficam na URL. Um valor na barra de
endereço que não esteja entre as opções da tela é ignorado na leitura (o filtro
fica vazio), em vez de ir para a API e virar um 400.

**Dashboard com duas fontes, separadas na tela.** Os cards de KPI e a série de
cada um vêm do snapshot (`delay`, `speed_loss`, `waste`, `oee` e a tendência),
do mais antigo ao mais recente da janela. As medições de indicador (efetivo,
meta e semáforo, calculados pela API) ficam numa seção própria, agrupadas por
dia e mostradas uma vez por dia: a API, fiel ao legado, devolve em cada
snapshot as 8 primeiras medições do dia, repetidas em todos os snapshots do
mesmo dia. O front não escolhe uma medição para representar o KPI nem desenha
meta sobre a série, porque o snapshot não tem meta nem semáforo por campo.

**CSS com tokens**, em variáveis CSS com `light-dark()`, para tema claro e
escuro, com escolha guardada pelo usuário. O tema guardado é aplicado antes da
primeira pintura por `/tema.js`, um script externo e não inline, porque a CSP
só permite script da própria origem. Semáforo e estados nunca dependem só de
cor: cada selo tem texto e uma forma distinta. O gráfico do dashboard é SVG
feito à mão em pequenos múltiplos, um por KPI, porque OEE (perto de 80%) e as
perdas (perto de 5%) não cabem num eixo só.

Toda tela tem estado de carregamento, vazio e erro com a mensagem `erro` da
API, e mostra `tempo_ms` e `consultas_sql` da resposta. Se uma atualização
falha com dados já na tela, aparece um aviso com "Tentar novamente" e os dados
da última consulta que deu certo continuam visíveis. Id 0 no contrato (o legado
usa 0 para referência ausente) aparece como "não informado", sem link.

**Foco gerenciado.** "Carregar mais" leva o foco para o primeiro item novo da
lista; "Limpar filtros" devolve o foco ao primeiro campo do formulário.

**nginx como proxy, em vez de CORS.** A imagem final é
`nginxinc/nginx-unprivileged` com versão fixa (`1.27.5-alpine`), sem root,
ouvindo na porta 80 do container (publicada na 8080 do host). O build usa a
mesma linha de Node da API (`node:24.21.0-alpine3.24`). O nginx serve o build e
encaminha `/api/` para `http://api:3000`, preservando o prefixo. O front sempre
chama `/api` na mesma origem; nenhum endereço de API vai embutido no build. Em
desenvolvimento, o Vite faz o mesmo proxy (`API_PROXY_TARGET`, padrão
`http://localhost:3000`). O nginx também responde `/health` para o healthcheck
do Compose, entrega `/assets/` com hash e cache imutável de um ano, e o
`index.html` sem cache, com fallback de SPA.

**Cabeçalhos de segurança no nginx**, em todas as respostas: `server_tokens
off`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`,
`X-Frame-Options: DENY` e `Content-Security-Policy` restrita a `'self'` (sem
script ou estilo inline, `frame-ancestors 'none'`).

## Consequências

- A API não habilita CORS, e não precisa: nenhum navegador fala com ela em
  outra origem. Se um consumidor de outra origem aparecer, a decisão volta.
- O contrato tipado do front (`web/src/api/contrato.ts`) trata os campos
  aditivos e `proximo_cursor` como obrigatórios. Quando o front ainda rodava
  contra o legado, eles eram opcionais e o front recalculava pilar mais
  demorado e presença no navegador; com a API nova garantindo os campos, esse
  recálculo saiu, e a regra existe só na API.
- As opções de filtro ainda são uma lista fixa no front, porque a API não
  expõe a lista de status de PIAP nem os turnos com horário. Os campos que
  faltam estão nas pendências do [`DECISOES.md`](../../DECISOES.md#pendências-conhecidas).
- Vitest com Testing Library cobre formatação, rotas, a leitura dos dados do
  painel, o foco, o cliente HTTP e as telas com estados de erro, vazio, falha
  de atualização e paginação: 8 arquivos, 58 testes.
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

**Biblioteca de gráficos.** Os gráficos são linhas simples, uma por campo do
snapshot; uma biblioteca resolveria o desenho, mas não a decisão de um eixo por
KPI, e aumentaria o pacote. O SVG à mão tem foco por teclado e descrição
textual.

**Escolher uma medição por KPI para pôr meta e semáforo no card.** As medições
são de indicadores, não dos campos do snapshot, e só as 8 primeiras do dia vêm
na resposta; qualquer escolha no front seria uma regra nova, fora da API.
