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

**TanStack Query para o estado do servidor.** Respostas ficam frescas por 30
segundos, sem refetch ao voltar o foco para a janela, e erro 4xx não é tentado
de novo (só falha de rede ou 5xx, uma vez). Trocar de filtro ou de página mantém
a página anterior na tela (`keepPreviousData`) até a nova chegar, sem piscar o
esqueleto.

**Listas por páginas, anterior e próxima.** A API pagina por keyset
([ADR 3](0003-contrato-do-legado-campos-aditivos-e-paginacao.md)): aceita
`limite` e `cursor`, devolve `proximo_cursor` e não tem total nem salto. As três
listas mostram uma página por vez, com "Anterior", "Página N" (sem "de M",
porque o total não existe) e "Próxima". Cada página é uma consulta própria,
chaveada por filtro, limite e cursor, e a seguinte é pré-buscada quando há
`proximo_cursor`, então "Próxima" costuma abrir sem espera.

- **Na URL** ficam `limite`, `pagina` e `cursor` da página atual, depois dos
  filtros: é o mínimo para recarregar e compartilhar o link reabrindo a mesma
  página. Número sem cursor, cursor sem número ou limite fora das opções é
  ignorado e a tela abre na página 1, como qualquer filtro inválido.
- **No estado do histórico** (`history.state`) fica a pilha dos cursores das
  páginas visitadas antes desta e o tamanho de uma página cheia. "Anterior"
  desempilha. A pilha sobrevive ao recarregar, mas não viaja no link: num link
  colado, "Anterior" vira "Início" e volta à página 1, em vez de inventar um
  cursor. A partir daí, cada página percorrida entra na pilha de novo.
- **Voltar e avançar do navegador** percorrem as páginas, porque cada troca
  é um `pushState`, inclusive "Anterior": o histórico registra cada página
  visitada, e Voltar desfaz o último movimento. Mudar filtro, janela ou itens
  por página também empilha uma entrada (Voltar desfaz o filtro) e volta à
  página 1, mantendo o tamanho escolhido. Só a digitação no campo Planta
  substitui a entrada, para não empilhar um número por tecla.
- **Faixa de itens** ("reuniões 13–24") só quando é verificável: na página 1,
  ou quando a pilha do histórico cobre todas as páginas antes desta e guarda o
  tamanho de uma página cheia. Num link colado (ou depois dele) a tela mostra o
  número de página da URL e só a quantidade de itens, porque o cursor não diz
  quantos itens ficaram para trás.
- **A ata volta para a lista de onde veio.** Ao abrir uma reunião pelo livro, a
  rota da lista (filtros, página e pilha) vai no `history.state` da ata, e
  "← Livro de reuniões" volta para ela. Ata aberta por link colado volta ao
  livro sem filtro.
- **Itens por página**: "Padrão da API" (não envia `limite`), 10, 25, 50 e
  100, declarados em `opcoes-de-filtro.ts`.
- Os controles ficam no rodapé da lista e, com seis itens ou mais, também no
  topo; os botões usam `aria-disabled` no início e no fim (e enquanto a página
  nova carrega), para não tirar o foco de quem acabou de apertá-los.
- Sem atalho de teclado: as setas e `Alt+←` já são do navegador e do leitor de
  tela, e nenhuma tecla livre seria natural.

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
fica vazio), em vez de ir para a API e virar um 400, e a entrada do histórico é
substituída pelo endereço canônico da rota lida, para a URL não guardar o que a
tela descartou (`?dias=7` no painel, por exemplo, que a API aceitaria mas a tela
não oferece).

**O campo Planta espera a digitação.** Confirma 300 ms depois da última tecla,
no Enter ou ao sair do campo, para "123" ser uma consulta e não três; setas e
botões −/+ confirmam na hora.

**Painel com duas fontes, separadas na tela.** Os mostradores de KPI e a série
de cada um vêm do snapshot (`delay`, `speed_loss`, `waste`, `oee` e a tendência),
do mais antigo ao mais recente da janela. As medições de indicador (efetivo,
meta e semáforo, calculados pela API) ficam numa seção própria, agrupadas por
dia e mostradas uma vez por dia: a API, fiel ao legado, devolve em cada
snapshot as 8 primeiras medições do dia, repetidas em todos os snapshots do
mesmo dia. O front não escolhe uma medição para representar o KPI nem desenha
meta sobre a série, porque o snapshot não tem meta nem semáforo por campo.

**CSS com tokens**, em variáveis CSS com `light-dark()`, para tema claro e
escuro, com escolha guardada pelo usuário. O tema guardado é aplicado antes da
primeira pintura por `/tema.js`, um script externo e não inline, porque a CSP
só permite script da própria origem. A identidade visual, a paleta em que a
cor é reservada para estado, a tipografia auto-hospedada e os desenhos em SVG
(faixa de pilares, escada de níveis, símbolo de nível) estão no
[ADR 12](0012-identidade-visual-e-sistema-de-design.md). O gráfico do painel
continua SVG feito à mão em pequenos múltiplos, um por KPI, porque OEE (perto
de 80%) e as perdas (perto de 5%) não cabem num eixo só.

**Estrutura de navegação.** Um trilho lateral fixo no desktop leva a marca, as
quatro telas numeradas, a legenda dos sinais e o tema; abaixo de 1024 px ele
vira uma barra compacta no topo. Toda tela tem a mesma cabeça, com a pergunta
que ela responde e o mostrador de consulta.

Toda tela tem estado de carregamento (um esqueleto no formato da tela: linhas
do livro, ficha da ata, andon e mostradores do painel), vazio e erro com a
mensagem `erro` da API, e mostra `tempo_ms` e `consultas_sql` da resposta na
cabeça da página. Se uma atualização
falha com dados já na tela, aparece um aviso com "Tentar novamente" e os dados
da última consulta que deu certo continuam visíveis. Id 0 no contrato (o legado
usa 0 para referência ausente) aparece como "não informado", sem link.

**Foco gerenciado.** Trocar de página pelos controles leva o foco ao título da
lista ("Página 2 · reuniões 13–24"), que diz onde se está; voltar do navegador
não mexe no foco e anuncia a página por uma região status. "Limpar filtros"
devolve o foco ao primeiro campo do formulário.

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
  painel, o foco, o cliente HTTP, as telas com estados de erro, vazio, falha
  de atualização e paginação (pilha de cursores, URL, link colado, voltar do
  navegador, volta à página 1 ao filtrar, última página, foco, filtro que
  empilha entrada, faixa só com pilha coerente, URL canônica, volta da ata à
  lista de origem, atraso do campo Planta), e os primitivos do sistema visual:
  12 arquivos, 142 testes.
- Sem rota de plantas na API, o filtro de planta é um campo numérico validado
  (inteiro a partir de 1), com botões e setas de passo, e mostra o nome da
  planta que a própria resposta trouxe (o `planta` do painel, o `planta_nome`
  das reuniões filtradas). O front não lista plantas nem as guarda. No painel,
  planta inexistente mostra o 404 da própria API; no livro, que não dá 404,
  uma primeira página vazia faz a nota do campo dizer "Planta #N · nenhum
  registro nesta lista", sem afirmar que a planta não existe.

## Alternativas descartadas

**"Carregar mais" com `useInfiniteQuery`.** Foi a primeira versão. A lista
crescia sem fim, a URL não dizia onde se estava (recarregar voltava ao começo)
e, depois de algumas cargas, o mostrador de consulta e o foco ficavam presos à
última página buscada. Página por página dá um endereço para cada trecho.

**Páginas numeradas com salto.** Exigiriam o total e o deslocamento, que a API
não tem e não vai ter (ADR 3). Calcular no front buscando todas as páginas
seria pior do que a lista que cresce.

**Pilha de cursores na URL.** Faria "Anterior" funcionar até num link colado,
mas o endereço cresceria um id por página e levaria um histórico de navegação
que não é de quem recebe o link.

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

**Escolher uma medição por KPI para pôr meta e semáforo no mostrador.** As medições
são de indicadores, não dos campos do snapshot, e só as 8 primeiras do dia vêm
na resposta; qualquer escolha no front seria uma regra nova, fora da API.
