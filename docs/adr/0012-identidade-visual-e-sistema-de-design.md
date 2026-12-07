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

**Instrumentos, não enfeites.** O cronômetro é uma régua fixa de 60 minutos com
marcas a cada 15, preenchida na cor do `status_tempo`. A régua é uma escala de
leitura, não uma meta: o tempo esperado por nível é regra da API e não vem no
contrato, então o front não o desenha. A faixa de tempo por pilar é proporcional
aos segundos de cada pilar, na ordem da API, e destaca o
`pilar_mais_demorado` que a API entrega (com empate, só o que ela aponta). Os
desenhos são SVG com atributos, com larguras em porcentagem, porque `style-src
'self'` não deixa usar estilo inline.

**Telemetria como instrumento.** `tempo_ms` e `consultas_sql` aparecem em toda
tela no mesmo lugar, na cabeça da página, como um mostrador "Consulta · 6 ms ·
5 SQL".

**Movimento quase nenhum.** Só o esqueleto pisca em dois passos, e
`prefers-reduced-motion` o desliga.

## Consequências

- Os rótulos de estado (`web/src/lib/rotulos.ts`) carregam tom e glifo. O front
  continua sem reaplicar regra: o tom é uma tradução do código que a API manda.
- A régua do cronômetro não diz se a reunião passou do previsto; quem diz é o
  `status_tempo`, ao lado dela. Se a API passar a expor o tempo esperado por
  nível, a marca de previsto entra na régua sem regra nova no navegador.
- As fontes somam cerca de 145 kB em woff2 (sete arquivos, só os pesos usados),
  baixados uma vez e servidos com cache imutável.
- O CSS foi trocado por inteiro; as classes antigas (`cartao`, `selo`,
  `metrica`) não existem mais.
- Os testes cobrem as regras do sistema que não dependem de olhar a tela: glifo
  distinto por estado, verde só em semáforo, traços acesos por nível, régua no
  limite e um segundo acima, faixa proporcional e destaque com empate, escada
  com origem e destino, passo de planta e alternância de tema.

## Alternativas descartadas

**Manter os cartões e trocar só a paleta.** O problema não era a cor do azul: era
cada reunião virar uma caixa com quatro caixinhas dentro, o que dá doze
reuniões numa tela grande e nenhuma comparação em coluna. O livro em linhas põe
o dobro na mesma altura e alinha cronômetro com cronômetro.

**Cor por nível (N1 a N5) e por status.** Era o que gerava as pílulas por toda
parte. Nível é posição na hierarquia, não estado, e já tem forma própria no
símbolo; status de reunião não é bom nem ruim.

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
componente e meia dúzia de primitivos (sinal, nível, régua, faixa, escada,
verificação).

**Larguras proporcionais por `style` inline.** Funciona pelo CSSOM, mas
depende de um detalhe de como o React aplica estilo e contraria a política
declarada. SVG com porcentagem em atributo dá o mesmo desenho sem exceção.
