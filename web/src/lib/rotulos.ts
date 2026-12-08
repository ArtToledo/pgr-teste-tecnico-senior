import { humanizar } from './formatar';

export type Tom = 'ok' | 'atencao' | 'critico' | 'neutro';

export type Glifo =
  | 'circulo'
  | 'triangulo'
  | 'losango'
  | 'traco'
  | 'visto'
  | 'andamento'
  | 'agenda'
  | 'cancelado'
  | 'sobe'
  | 'desce'
  | 'segue';

export interface Rotulo {
  texto: string;
  tom: Tom;
  glifo: Glifo;
  esperado: boolean;
}

const GLIFO_DO_TOM: Readonly<Record<Tom, Glifo>> = {
  ok: 'circulo',
  atencao: 'triangulo',
  critico: 'losango',
  neutro: 'traco',
};

function sinal(texto: string, tom: Tom, glifo: Glifo = GLIFO_DO_TOM[tom]): Rotulo {
  return { texto, tom, glifo, esperado: false };
}

function esperado(rotulo: Rotulo): Rotulo {
  return { ...rotulo, esperado: true };
}

type Mapa = Readonly<Record<string, Rotulo>>;

function rotular(mapa: Mapa, codigo: string): Rotulo {
  return mapa[codigo.trim().toUpperCase()] ?? sinal(humanizar(codigo), 'neutro');
}

const SEMAFORO: Mapa = {
  VERDE: sinal('Verde', 'ok'),
  AMARELO: sinal('Amarelo', 'atencao'),
  VERMELHO: sinal('Vermelho', 'critico'),
};

const STATUS_TEMPO: Mapa = {
  NO_PRAZO: esperado(sinal('No prazo', 'neutro', 'visto')),
  MUITO_CURTA: sinal('Muito curta', 'atencao'),
  ACIMA_DO_PREVISTO: sinal('Acima do previsto', 'atencao'),
  ESTOURO_CRITICO: sinal('Estouro crítico', 'critico'),
};

const NIVEL_ALERTA: Mapa = {
  NORMAL: esperado(sinal('Alerta normal', 'neutro')),
  MODERADO: sinal('Alerta moderado', 'atencao'),
  ALTO: sinal('Alerta alto', 'critico'),
};

const SAUDE: Mapa = {
  ESTAVEL_N1: sinal('Estável · rotina N1', 'ok'),
  OBSERVACAO_N2: sinal('Observação · N2', 'neutro', 'circulo'),
  ATENCAO_REVISAR_N3: sinal('Atenção · revisar no N3', 'atencao'),
  CRITICO_ESCALONAR_N4: sinal('Crítico · escalonar ao N4', 'critico'),
};

const PRIORIDADE: Mapa = {
  P0_IMEDIATA: sinal('P0 · imediata', 'critico'),
  P1_ALTA: sinal('P1 · alta', 'atencao'),
  P2_MEDIA: sinal('P2 · média', 'neutro'),
  P3_ROTINA: sinal('P3 · rotina', 'neutro', 'circulo'),
};

const TIPO_MOVIMENTO: Mapa = {
  ESCALONAMENTO_DIRETO: sinal('Subida direta', 'neutro', 'sobe'),
  ESCALONAMENTO_ACELERADO: sinal('Subida acelerada', 'atencao'),
  ESCALONAMENTO_EMERGENCIAL: sinal('Subida emergencial', 'critico'),
  REABERTURA_MESMO_NIVEL: sinal('Reabertura no mesmo nível', 'neutro', 'segue'),
  DEVOLUCAO_NIVEL_INFERIOR: sinal('Devolução a nível inferior', 'neutro', 'desce'),
  INDEFINIDO: sinal('Movimento indefinido', 'neutro'),
};

const TENDENCIA: Mapa = {
  MELHORA: sinal('Melhora', 'neutro', 'sobe'),
  ESTAVEL: sinal('Estável', 'neutro', 'segue'),
  QUEDA: sinal('Queda', 'neutro', 'desce'),
};

const STATUS: Mapa = {
  CONCLUIDA: esperado(sinal('Concluída', 'neutro', 'visto')),
  CONCLUIDO: sinal('Concluído', 'neutro', 'visto'),
  EM_ANDAMENTO: sinal('Em andamento', 'neutro', 'andamento'),
  AGENDADA: sinal('Agendada', 'neutro', 'agenda'),
  CANCELADA: sinal('Cancelada', 'neutro', 'cancelado'),
  CANCELADO: sinal('Cancelado', 'neutro', 'cancelado'),
  NAO_INICIADO: sinal('Não iniciado', 'neutro', 'agenda'),
  ABERTO: sinal('Aberto', 'neutro', 'agenda'),
  EM_ANALISE: sinal('Em análise', 'neutro', 'andamento'),
  EM_TRATATIVA: sinal('Em tratativa', 'neutro', 'andamento'),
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

export const rotuloSemaforo = (codigo: string) => rotular(SEMAFORO, codigo);
export const rotuloStatusTempo = (codigo: string) => rotular(STATUS_TEMPO, codigo);
export const rotuloNivelAlerta = (codigo: string) => rotular(NIVEL_ALERTA, codigo);
export const rotuloSaude = (codigo: string) => rotular(SAUDE, codigo);
export const rotuloPrioridade = (codigo: string) => rotular(PRIORIDADE, codigo);
export const rotuloTipoMovimento = (codigo: string) => rotular(TIPO_MOVIMENTO, codigo);
export const rotuloTendencia = (codigo: string) => rotular(TENDENCIA, codigo);
export const rotuloStatus = (codigo: string) => rotular(STATUS, codigo);
