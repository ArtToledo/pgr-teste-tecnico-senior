# 6. Uma regra de semáforo, com o erro do resumo corrigido

Status: aceita

## Contexto

O semáforo de um indicador aparece em duas rotas, e o legado tem uma regra para
cada uma:

- **Dashboard** (`MotorIndicadoresLegado.cs:454-500`): para OEE, maior é
  melhor (`>= limite_verde` verde, `>= limite_amarelo` amarelo, senão
  vermelho); para Delay, Speed Loss e Waste, menor é melhor (`<= limite_verde`
  verde, `<= limite_amarelo` amarelo, senão vermelho).
- **Resumo da reunião** (`GerenciadorCrDigital.cs:690-718`, com o comentário
  "ajuste turno B"): para OEE, `se valor < limite_amarelo então (valor >=
  limite_verde ? AMARELO : VERMELHO) senão VERDE`.

Com os limites do enunciado para OEE (verde 85, amarelo 75), a regra do resumo
nunca devolve AMARELO: abaixo de 75 o valor não pode ser maior ou igual a 85,
então sai VERMELHO; de 75 para cima sai VERDE. Um OEE de 80, que o dashboard
mostra como AMARELO, aparece VERDE no resumo da mesma reunião. Para os outros
três indicadores as duas regras dão o mesmo resultado.

`docs/use-cases.md` (seção 2.2) descreve um semáforo só, com as três faixas.

## Decisão

**Uma regra, no domínio: `Indicador.classificar(valor)`**, chamada pelas duas
rotas. A direção é uma propriedade do indicador (`Indicador.direcao`), não um
`if (nome == "OEE")` em cada lugar que classifica:

```
atinge(limite) = direção é MAIOR_E_MELHOR ? valor >= limite : valor <= limite
VERDE se atinge(limite_verde); senão AMARELO se atinge(limite_amarelo); senão VERMELHO
```

Como a tabela `indicador` não tem coluna de direção e não pode ganhar uma (o
legado roda no mesmo banco), a direção é derivada do nome num lugar só: o
conjunto dos indicadores em que maior é melhor, hoje só OEE.

**O resumo passa a devolver AMARELO para OEE entre 75 e 85.** É uma correção
declarada: está no [`DECISOES.md`](../../DECISOES.md#4-correções-de-comportamento-declaradas)
e é uma das divergências declaradas da suíte de paridade, que conta 10 casos
atingidos nas 224 requisições comparadas.

Limite, meta e unidade nulos valem 0 e `%`, como o `LerDouble` e o `?? "%"` do
legado. Isso fica na restauração do `Indicador`, para nenhum adaptador precisar
lembrar.

## Consequências

- Dashboard e resumo não podem mais divergir: há um método, e os testes
  unitários cobrem as bordas dos dois limites nas duas direções (85, 84,99,
  75 e 74,99 para OEE; 4, 4,01, 8 e 8,01 para Delay).
- Um consumidor que dependesse do VERDE do resumo para OEE entre 75 e 85 vê
  AMARELO. É a correção com mais efeito nos dados do enunciado: 10 das 221
  requisições da paridade são atingidas.
- Um indicador novo em que maior é melhor precisa entrar no conjunto do
  domínio. Se a tabela ganhar uma coluna de direção, o conjunto vira leitura da
  coluna, e a regra não muda.

## Alternativas descartadas

**Manter a regra do resumo por paridade.** O contrato preservado é o formato,
não um erro que contradiz a outra rota e a especificação. Copiar a divergência
para o código novo exigiria duas regras de novo, e um teste que fixasse o
comportamento errado.

**Coluna `direcao` em `indicador`.** É o lugar certo para a informação, mas
muda o schema que o legado usa. Fica registrado para quando o legado sair.
