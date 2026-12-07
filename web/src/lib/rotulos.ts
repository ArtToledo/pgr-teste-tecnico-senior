import { humanizar } from './formatar';

export type Tom = 'ok' | 'atencao' | 'critico' | 'neutro' | 'destaque';

export interface Rotulo {
  texto: string;
  tom: Tom;
}

type Mapa = Readonly<Record<string, Rotulo>>;

function rotular(mapa: Mapa, codigo: string): Rotulo {
  return mapa[codigo.trim().toUpperCase()] ?? { texto: humanizar(codigo), tom: 'neutro' };
}

const SEMAFORO: Mapa = {
  VERDE: { texto: 'Verde', tom: 'ok' },
  AMARELO: { texto: 'Amarelo', tom: 'atencao' },
  VERMELHO: { texto: 'Vermelho', tom: 'critico' },
};

const STATUS_TEMPO: Mapa = {
  NO_PRAZO: { texto: 'No prazo', tom: 'ok' },
  MUITO_CURTA: { texto: 'Muito curta', tom: 'atencao' },
  ACIMA_DO_PREVISTO: { texto: 'Acima do previsto', tom: 'atencao' },
  ESTOURO_CRITICO: { texto: 'Estouro crítico', tom: 'critico' },
};

const NIVEL_ALERTA: Mapa = {
  NORMAL: { texto: 'Alerta normal', tom: 'ok' },
  MODERADO: { texto: 'Alerta moderado', tom: 'atencao' },
  ALTO: { texto: 'Alerta alto', tom: 'critico' },
};

const SAUDE: Mapa = {
  ESTAVEL_N1: { texto: 'Estável · rotina N1', tom: 'ok' },
  OBSERVACAO_N2: { texto: 'Observação · N2', tom: 'neutro' },
  ATENCAO_REVISAR_N3: { texto: 'Atenção · revisar no N3', tom: 'atencao' },
  CRITICO_ESCALONAR_N4: { texto: 'Crítico · escalonar ao N4', tom: 'critico' },
};

const PRIORIDADE: Mapa = {
  P0_IMEDIATA: { texto: 'P0 · imediata', tom: 'critico' },
  P1_ALTA: { texto: 'P1 · alta', tom: 'atencao' },
  P2_MEDIA: { texto: 'P2 · média', tom: 'neutro' },
  P3_ROTINA: { texto: 'P3 · rotina', tom: 'ok' },
};

const TIPO_MOVIMENTO: Mapa = {
  ESCALONAMENTO_DIRETO: { texto: 'Subida direta', tom: 'neutro' },
  ESCALONAMENTO_ACELERADO: { texto: 'Subida acelerada', tom: 'atencao' },
  ESCALONAMENTO_EMERGENCIAL: { texto: 'Subida emergencial', tom: 'critico' },
  REABERTURA_MESMO_NIVEL: { texto: 'Reabertura no mesmo nível', tom: 'neutro' },
  DEVOLUCAO_NIVEL_INFERIOR: { texto: 'Devolução a nível inferior', tom: 'neutro' },
  INDEFINIDO: { texto: 'Movimento indefinido', tom: 'neutro' },
};

const TENDENCIA: Mapa = {
  MELHORA: { texto: 'Melhora', tom: 'ok' },
  ESTAVEL: { texto: 'Estável', tom: 'neutro' },
  QUEDA: { texto: 'Queda', tom: 'critico' },
};

const STATUS: Mapa = {
  CONCLUIDA: { texto: 'Concluída', tom: 'ok' },
  CONCLUIDO: { texto: 'Concluído', tom: 'ok' },
  EM_ANDAMENTO: { texto: 'Em andamento', tom: 'destaque' },
  AGENDADA: { texto: 'Agendada', tom: 'neutro' },
  CANCELADA: { texto: 'Cancelada', tom: 'neutro' },
  CANCELADO: { texto: 'Cancelado', tom: 'neutro' },
  NAO_INICIADO: { texto: 'Não iniciado', tom: 'neutro' },
  ABERTO: { texto: 'Aberto', tom: 'atencao' },
  EM_ANALISE: { texto: 'Em análise', tom: 'destaque' },
  EM_TRATATIVA: { texto: 'Em tratativa', tom: 'destaque' },
};

const PERIODO: Readonly<Record<string, string>> = {
  DIA: 'do dia',
  MES: 'do mês',
  TRIMESTRE: 'do trimestre',
  ANO: 'do ano',
};

export function textoDoPeriodo(codigo: string): string {
  return PERIODO[codigo.trim().toUpperCase()] ?? humanizar(codigo).toLowerCase();
}

export const STATUS_PIAP = ['ABERTO', 'EM_ANALISE', 'EM_TRATATIVA', 'CONCLUIDO'] as const;

export const rotuloSemaforo = (codigo: string) => rotular(SEMAFORO, codigo);
export const rotuloStatusTempo = (codigo: string) => rotular(STATUS_TEMPO, codigo);
export const rotuloNivelAlerta = (codigo: string) => rotular(NIVEL_ALERTA, codigo);
export const rotuloSaude = (codigo: string) => rotular(SAUDE, codigo);
export const rotuloPrioridade = (codigo: string) => rotular(PRIORIDADE, codigo);
export const rotuloTipoMovimento = (codigo: string) => rotular(TIPO_MOVIMENTO, codigo);
export const rotuloTendencia = (codigo: string) => rotular(TENDENCIA, codigo);
export const rotuloStatus = (codigo: string) => rotular(STATUS, codigo);
