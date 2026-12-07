export interface DivergenciaDeclarada {
  readonly motivo: string;
  readonly requisicao: RegExp;
  readonly campo: RegExp;
  readonly quando?: (contextoNoLegado: Readonly<Record<string, unknown>>) => boolean;
}

export const LISTAS_SEM_ORDEM_NO_LEGADO = [
  '$.participantes',
  '$.pilares',
  '$.indicadores',
  '$.planos_acao',
  '$.planos_acao[*].comentarios',
  '$.piaps',
  '$.comentarios',
];

export const DIVERGENCIAS_DECLARADAS: readonly DivergenciaDeclarada[] = [
  {
    motivo:
      'semaforo do OEE no resumo: com o OEE entre o limite amarelo (75) e o verde (85) o legado devolve VERDE; a API devolve AMARELO, com a mesma regra do dashboard',
    requisicao: /^\/api\/reunioes\/\d+\/resumo/,
    campo: /^\$\.indicadores\[\*\]\.semaforo$/,
    quando: (indicador) => indicador.nome === 'OEE',
  },
  {
    motivo:
      '/health enxuto: a API nao expoe nome do servico legado, horario da ultima requisicao nem o contador global de consultas',
    requisicao: /^\/health$/,
    campo: /^\$\.(servico|ultimaRequisicaoEm|consultasAcumuladas)$/,
  },
  {
    motivo:
      'ids gigantes (planta acima de INTEGER no dashboard, ids com 16 ou mais digitos): a API responde 400; o legado responde 500 com a mensagem da excecao (dashboard), 404 (resumo) ou lista vazia (filtro de reunioes)',
    requisicao: /[=/]\d{16,}|\/api\/dashboard\/\d{10,}/,
    campo: /.*/,
  },
  {
    motivo:
      'caminho malformado: o legado separa o caminho por "/" e aceita segmento vazio ou extra; a API responde 404 de rota',
    requisicao: /^\/api\/(dashboard\/(\d+\/.+)?$|reunioes\/(\/|\d+\/.+\/)resumo)/,
    campo: /.*/,
  },
  {
    motivo:
      'override_valor em texto: o legado le com double.TryParse(NumberStyles.Any, InvariantCulture), entao "1,5" vira 15, "1e2" vira 100, "(5)" e "5-" viram -5 e "Infinity" e aceito; a API le virgula como separador decimal e o resto como ausente. A massa do enunciado so tem ponto, entao nenhum caso atinge',
    requisicao: /^\/api\/(dashboard\/\d+|reunioes\/\d+\/resumo)/,
    campo:
      /^\$\.(snapshots\[\*\]\.kpis|indicadores)\[\*\]\.(override_valor|valor_efetivo|semaforo)$/,
    quando: (medicao) => medicao.override_valor !== null,
  },
  {
    motivo:
      'meta_indicador.valor em texto: a mesma leitura do override_valor; a API le "7,5" como 7,5 e o legado como 75. A massa do enunciado so tem ponto, entao nenhum caso atinge',
    requisicao: /^\/api\/dashboard\/\d+/,
    campo: /^\$\.snapshots\[\*\]\.kpis\[\*\]\.meta$/,
  },
  {
    motivo:
      'URL com escape percentual invalido: o legado reescreve o caminho e responde 404 de rota ou 400 do parametro; a API responde 400 "URL inválida" com o caminho recebido',
    requisicao: /%(?![0-9A-Fa-f]{2})/,
    campo: /.*/,
  },
  {
    motivo:
      'status com letra que muda de tamanho na caixa alta ("a" seguido do U+00DF): o ToUpperInvariant do legado mantem o U+00DF e a regex [A-Z0-9_] recusa com 400; o toUpperCase do JavaScript gera "ASS", que passa e devolve lista vazia',
    requisicao: /^\/api\/piaps\?.*status=[^&]*%C3%9F/i,
    campo: /.*/,
  },
];

export const DIVERGENCIAS_SEM_CASO_COMPARAVEL: readonly string[] = [
  'kpis do dashboard: o legado busca as medicoes do dia com LIMIT 8 sem ORDER BY (MotorIndicadoresLegado.cs:245-249), entao quais 8 aparecem depende da ordem fisica; a API fixa ORDER BY id. Com a massa recem-carregada a ordem fisica e a de id e as respostas coincidem; o LIMIT 8, que trunca dias com ate 51 medicoes, foi mantido por fidelidade',
  '500: o legado devolve a mensagem da rota e "detalhe" com o texto da excecao; a API devolve {"erro": "Erro interno"}, sem detalhe. Nao ha como provocar a falha nos dois servicos com a mesma requisicao, entao nenhum caso compara',
];
