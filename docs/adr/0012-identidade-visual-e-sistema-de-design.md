# 12. Identidade visual Cadência e sistema de design "cor é sinal"

Status: aceita

## Contexto

A primeira versão do front funcionava, mas parecia um modelo pronto: grade de
cartões arredondados, pílulas coloridas em todo estado, azul genérico e fonte do
sistema. Quem usa estas telas é o facilitador de turno diante de um telão ou
tablet no chão de fábrica, o coordenador e o gerente de planta. Eles precisam
ler o estado em segundos, a alguns metros, e achar o desvio. Com verde, amarelo,
vermelho e azul espalhados por status, níveis e marcadores, o desvio competia
com tudo o que estava normal.

As referências do mundo real dessa gente não são dashboards de SaaS: são o
quadro de gestão à vista, o andon, a sinalização industrial, a folha de
verificação e o cronômetro.

## Decisão

**Marca: Cadência, com o CR Digital como módulo.** Rotina é ritmo: reunião com
hora, pilar com tempo, problema que sobe de nível em compasso. O símbolo são
cinco traços verticais em alturas crescentes com o topo cortado na mesma
diagonal: os níveis N1 a N5 e, ao mesmo tempo, as marcas de um cronômetro. O
corte diagonal afasta o desenho do ícone de sinal de celular e ainda se lê a
16 px. O logotipo é a Barlow Condensed 700 em caixa-alta, convertida em contorno
SVG para não depender da fonte. Os arquivos estão em
[`docs/marca/`](../marca): símbolo e versão horizontal para fundo claro e escuro,
e o favicon (símbolo em papel sobre grafite). O símbolo também é elemento de
sistema: o indicador de nível é o símbolo com n traços acesos, e a escada dos
escalonamentos é o mesmo desenho em escala maior.

**Cor é sinal.** A interface é quase monocromática, grafite sobre papel. Verde,
amarelo e vermelho aparecem só onde a API manda um estado:

- verde, só em semáforo de verdade (`semaforo` de indicador e de plano) e na
  faixa de andon da `saude_operacional`;
- nos demais estados calculados pela API (`status_tempo`, `nivel_alerta`,
  `prioridade`, `tipo_movimento`), o normal fica em tinta, e só o desvio ganha
  amarelo ou vermelho;
- status de reunião, de PIAP e de plano, tendência e presença são
  monocromáticos, distinguidos por glifo.

Um único azul de sinalização de ação obrigatória marca link, foco e seleção.
Sem gradiente decorativo, sem sombra, sem transparência de vidro. Todo estado se
lê por forma e texto, além da cor: círculo para dentro da meta, triângulo
contornado (como a placa de advertência) para atenção, losango para crítico,
traço para sem desvio, e glifos próprios para concluída, em andamento,
agendada, cancelada, sobe, desce e segue.

**Dois temas com os mesmos papéis.** "Papel": fundo osso quente (`#f2efe7`) e
tinta grafite (`#1b1e21`). "Sala de controle": grafite profundo (`#141719`) e
tinta clara (`#e8e5dd`). Os tokens são `light-dark()` em
`web/src/styles/tokens.css`, e a alternância continua no `/tema.js` externo por
causa da CSP. Contraste verificado nos dois temas: texto principal acima de
14:1, texto secundário e rótulos acima de 4,5:1 inclusive no fundo rebaixado,
verde, vermelho e o texto de atenção acima de 5:1, e o texto sobre cada cor de
andon acima de 5:1. O amarelo de glifo não alcança 3:1 sobre o papel, por isso
leva contorno grafite.

**Tipografia auto-hospedada**, via `@fontsource`, só o subconjunto latino, com
`font-display: swap` (a CSP é `'self'`): Barlow Condensed 600 e 700 para
títulos, sinais e números grandes, porque a grotesca condensada de sinalização
cabe mais em cada linha e se lê de longe; IBM Plex Sans 400, 500 e 600 para o
texto; IBM Plex Mono 400 e 500 para dados, ids e horários. Todo número é
tabular. Hierarquia por rótulo pequeno em caixa-alta com espaçamento e valor
grande.

**Forma e densidade de quadro.** Cantos retos (raio de 2 px só em campo de
formulário), fios finos e réguas de 2 px no lugar de caixas, grade de 4 e
8 px. As listas são registros em linha: reuniões viram um livro de turno, com
colunas alinhadas e a linha inteira levando à ata. A linha usa container query,
então vira bloco empilhado quando a lista estreita, sem rolagem horizontal em
390 px.

**O normal fica em silêncio.** Numa lista em que quase toda linha está no
estado esperado, repetir "Alerta normal" ou "Concluída" em cada uma é ruído que
compete com o desvio. No livro de turno, alerta normal, tempo no prazo e
reunião concluída (os códigos marcados como `esperado` em `rotulos.ts`) viram um
traço discreto em tinta apagada, o mesmo "sem desvio" da legenda; ao lado do
tempo, que já ocupa a célula, nem o traço aparece. O texto continua no DOM,
escondido só da vista, então o leitor de tela ouve "Alerta: Alerta normal". Só
o desvio (atenção, crítico, cancelada, em andamento, agendada) aparece com glifo
e texto. Código desconhecido nunca é tratado como esperado. Na linha empilhada
do celular, onde não há cabeçalho de coluna, a célula só com o esperado some da
vista: um traço solto ali não diria de quê. No desktop, status e alerta dividem uma
coluna só, na ponta da linha, com o cabeçalho "Status / Alerta" empilhado: uma
reunião sem desvio mostra um único traço, e o que estiver em desvio aparece no
lugar dele. Duas colunas quase sempre de traços eram espaço morto que empurrava
os números para longe do cronômetro.

**Instrumentos, não enfeites.** O cronômetro é o tempo em mono tabular e, ao
lado, o estado do `status_tempo`. A primeira versão tinha uma régua fixa de 60
minutos preenchida na cor do estado; ela saiu porque o tempo previsto por nível
é regra da API e não vem no contrato, e uma escala fixa sugeria uma meta que o
front não conhece (uma reunião N1 de 26 minutos enchia menos da metade da régua
e mesmo assim estourava). A faixa de tempo por pilar é proporcional aos segundos
de cada pilar, na ordem da API, e destaca o `pilar_mais_demorado` que a API
entrega (com empate, só o que ela aponta). O rótulo de cada segmento é escolhido
pela largura medida do desenho (`ResizeObserver`): o nome quando cabe, a sigla
quando só ela cabe (três letras, ou as iniciais de um nome composto), e o número
que liga à legenda abaixo no limite; todo segmento tem `title` com número, nome e
tempo. Os desenhos são SVG com atributos, com larguras em porcentagem, porque
`style-src 'self'` não deixa usar estilo inline. Marcas pequenas têm pixel
inteiro: os elos da cadeia são barras sólidas de 4 × 12 px, e o símbolo de nível
na cadeia de escalonamento é uma versão compacta de 23 × 16 px com barras de
3 px em coordenadas inteiras e `shape-rendering: crispEdges`, porque o símbolo
da marca reduzido a 16 px caía em meio pixel e borrava.

**Tabelas que empilham.** Indicadores, planos, medições e snapshots são tabelas
de verdade no desktop. Quando o contêiner fica abaixo de 720 px, cada linha vira
um bloco: o cabeçalho da linha em cima e cada célula como "rótulo: valor", em
duas colunas de pares quando cabem. O rótulo vem de `data-rotulo` por
`content: attr(data-rotulo) / ''`, escondido da árvore de acessibilidade para
não ser lido duas vezes; os papéis `table`, `row`, `columnheader`, `rowheader` e
`cell` são explícitos porque alguns navegadores descartam a semântica de tabela
quando o `display` muda, e o cabeçalho fica escondido só da vista.

**Legenda alcançável no celular.** Abaixo de 1024 px o trilho vira barra e a
legenda dos sinais não cabe fixa; um botão com os três glifos abre e fecha a
legenda logo abaixo da barra (`aria-expanded`, `aria-controls`, Esc fecha e
devolve o foco ao botão).

**Telemetria como instrumento.** `tempo_ms` e `consultas_sql` aparecem em toda
tela no mesmo lugar, na cabeça da página, como um mostrador "Consulta · 6 ms ·
5 SQL".

**Movimento quase nenhum.** Só o esqueleto pisca em dois passos, e
`prefers-reduced-motion` o desliga.

## Consequências

- Os rótulos de estado (`web/src/lib/rotulos.ts`) carregam tom e glifo. O front
  continua sem reaplicar regra: o tom é uma tradução do código que a API manda.
- O cronômetro não diz quanto faltou ou sobrou do previsto; diz o tempo e o
  `status_tempo`. Se a API passar a expor o tempo esperado por nível, ele entra
  ao lado do tempo sem regra nova no navegador.
- No livro, uma linha sem desvio é quase só números; quem procura o estado de
  uma reunião normal o encontra no traço e na ata, não num rótulo repetido.
- As fontes somam cerca de 145 kB em woff2 (sete arquivos, só os pesos usados),
  baixados uma vez e servidos com cache imutável.
- O CSS foi trocado por inteiro; as classes antigas (`cartao`, `selo`,
  `metrica`) não existem mais.
- Os testes cobrem as regras do sistema que não dependem de olhar a tela: glifo
  distinto por estado, verde só em semáforo, esperado em silêncio e desvio com
  texto, cronômetro sem régua, traços acesos por nível, faixa proporcional,
  destaque com empate e rótulo no tamanho que cabe, rótulo de coluna em cada
  célula, escada com origem e destino, passo de planta, legenda que abre e fecha
  e alternância de tema.

## Alternativas descartadas

**Manter os cartões e trocar só a paleta.** O problema não era a cor do azul: era
cada reunião virar uma caixa com quatro caixinhas dentro, o que dá doze
reuniões numa tela grande e nenhuma comparação em coluna. O livro em linhas põe
o dobro na mesma altura e alinha cronômetro com cronômetro.

**Cor por nível (N1 a N5) e por status.** Era o que gerava as pílulas por toda
parte. Nível é posição na hierarquia, não estado, e já tem forma própria no
símbolo; status de reunião não é bom nem ruim.

**Manter a régua do cronômetro com uma escala melhor.** Qualquer escala fixa (30,
60 ou 90 minutos) seria uma meta inventada no front; a única escala honesta é a
do previsto, que a API não expõe.

**Esconder o estado esperado por completo, sem traço.** Célula vazia não se
distingue de dado ausente. O traço é o "sem desvio" da legenda, e só some onde
já há um valor na célula ou onde não há cabeçalho que diga de que ele é.

**Verde em todo estado normal.** Uma lista inteira de "No prazo" e "Alerta
normal" em verde vira ruído e apaga o vermelho. No andon, verde é o estado de
operação; numa lista de registros, o normal não precisa chamar.

**Inter, Roboto ou a fonte do sistema.** Funcionam, mas são a cara de qualquer
painel. A condensada de sinalização cabe nos mostradores de 76 px sem quebrar e
lembra a placa de fábrica; a Plex tem números tabulares por padrão e uma mono da
mesma família.

**Fontes de CDN.** A CSP é `'self'` e o front não deve depender de rede externa
no chão de fábrica.

**Biblioteca de componentes ou Tailwind.** Trariam outro vocabulário visual para
desfazer. O sistema aqui são tokens, treze folhas de CSS por
componente e meia dúzia de primitivos (sinal, nível, cronômetro, faixa, escada,
verificação).

**Larguras proporcionais por `style` inline.** Funciona pelo CSSOM, mas
depende de um detalhe de como o React aplica estilo e contraria a política
declarada. SVG com porcentagem em atributo dá o mesmo desenho sem exceção.
