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
];
