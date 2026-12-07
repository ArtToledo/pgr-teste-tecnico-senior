import { ordemDoNivel } from '@/modules/reunioes/domain';

export type PrioridadeDoPiap = 'P0_IMEDIATA' | 'P1_ALTA' | 'P2_MEDIA' | 'P3_ROTINA';

export interface SinaisDoPiap {
  readonly top3: boolean;
  readonly goAndSee: boolean;
  readonly suporteSolicitado: boolean;
  readonly status: string | null;
  readonly impacto: string | null;
  readonly destinosEscalonados: readonly (string | null)[];
}

export const STATUS_DE_PIAP_ENCERRADO: readonly string[] = ['FECHADO', 'CONCLUIDO', 'RESOLVIDO'];

const NIVEL_DE_ORIGEM = 1;
const DESTINO_PRESUMIDO = 'N2';
const IMPACTO_GRAVE = ['PARADA', 'SEGURAN', 'CRITIC'];
const IMPACTO_MODERADO = ['VELOCIDADE', 'PERDA', 'QUALIDADE'];

const FAIXAS_DE_PRIORIDADE: readonly (readonly [number, PrioridadeDoPiap])[] = [
  [80, 'P0_IMEDIATA'],
  [55, 'P1_ALTA'],
  [30, 'P2_MEDIA'],
];

export function maiorNivelAtingido(destinos: readonly (string | null)[]): number {
  return destinos.reduce(
    (maior, destino) => Math.max(maior, ordemDoNivel(destino ?? DESTINO_PRESUMIDO)),
    NIVEL_DE_ORIGEM,
  );
}

export function pontuacaoDoPiap(sinais: SinaisDoPiap): number {
  const pontuacao =
    (sinais.top3 ? 35 : 0) +
    (sinais.goAndSee ? 20 : 0) +
    (sinais.suporteSolicitado ? 25 : 0) +
    pontosPelaQuantidadeDeEscalonamentos(sinais.destinosEscalonados.length) +
    pontosPeloNivelAlcancado(maiorNivelAtingido(sinais.destinosEscalonados)) +
    pontosPeloImpacto(sinais.impacto);

  return encerrado(sinais.status) ? Math.trunc(pontuacao / 4) : pontuacao;
}

export function classificarPrioridade(pontuacao: number): PrioridadeDoPiap {
  return FAIXAS_DE_PRIORIDADE.find(([minimo]) => pontuacao >= minimo)?.[1] ?? 'P3_ROTINA';
}

export function prioridadeDoPiap(sinais: SinaisDoPiap): PrioridadeDoPiap {
  return classificarPrioridade(pontuacaoDoPiap(sinais));
}

function pontosPelaQuantidadeDeEscalonamentos(quantidade: number): number {
  if (quantidade >= 3) {
    return 30;
  }

  return quantidade * 10;
}

function pontosPeloNivelAlcancado(nivel: number): number {
  if (nivel >= 4) {
    return 25;
  }

  return nivel === 3 ? 15 : 0;
}

function pontosPeloImpacto(impacto: string | null): number {
  const texto = impacto?.toUpperCase() ?? '';
  const contemAlguma = (palavras: readonly string[]) =>
    palavras.some((palavra) => texto.includes(palavra));

  if (contemAlguma(IMPACTO_GRAVE)) {
    return 25;
  }

  return contemAlguma(IMPACTO_MODERADO) ? 10 : 0;
}

function encerrado(status: string | null): boolean {
  return STATUS_DE_PIAP_ENCERRADO.includes(status?.trim().toUpperCase() ?? '');
}
