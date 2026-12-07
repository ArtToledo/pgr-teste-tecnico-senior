import { type CorDoSemaforo } from './indicador';

export type SaudeOperacional =
  'CRITICO_ESCALONAR_N4' | 'ATENCAO_REVISAR_N3' | 'OBSERVACAO_N2' | 'ESTAVEL_N1';

export interface IndicadoresDaJanela {
  readonly mediaOee: number;
  readonly mediaDelay: number;
  readonly mediaSpeedLoss: number;
  readonly mediaWaste: number;
  readonly qtdVermelhos: number;
  readonly qtdAmarelos: number;
  readonly qtdOverrides: number;
}

export interface KpiAvaliado {
  readonly semaforo: CorDoSemaforo;
  readonly overrideValor: number | null;
}

export interface SnapshotAvaliado {
  readonly oee: number;
  readonly delay: number;
  readonly speedLoss: number;
  readonly waste: number;
  readonly kpis: readonly KpiAvaliado[];
}

const CASAS_DAS_MEDIAS = 2;

const FAIXAS_DE_SAUDE: readonly (readonly [number, SaudeOperacional])[] = [
  [60, 'CRITICO_ESCALONAR_N4'],
  [35, 'ATENCAO_REVISAR_N3'],
  [15, 'OBSERVACAO_N2'],
];

export function arredondarMeioParaPar(valor: number, casas: number): number {
  const escala = 10 ** casas;
  const escalado = valor * escala;
  const piso = Math.floor(escalado);
  const fracao = escalado - piso;

  if (fracao > 0.5) {
    return (piso + 1) / escala;
  }

  if (fracao < 0.5) {
    return piso / escala;
  }

  return (piso % 2 === 0 ? piso : piso + 1) / escala;
}

export function pontuacaoDeRisco(janela: IndicadoresDaJanela): number {
  return (
    pontosDoOee(janela.mediaOee) +
    pontosAcimaDe(janela.mediaDelay, [8, 20], [5, 10]) +
    pontosAcimaDe(janela.mediaSpeedLoss, [6, 15], [3.5, 7]) +
    pontosAcimaDe(janela.mediaWaste, [4, 15], [2, 8]) +
    (janela.qtdVermelhos >= 4 ? 25 : janela.qtdVermelhos >= 2 ? 12 : 0) +
    (janela.qtdAmarelos >= 6 ? 10 : 0) +
    (janela.qtdOverrides >= 3 ? 10 : 0)
  );
}

export function classificarRisco(pontuacao: number): SaudeOperacional {
  return FAIXAS_DE_SAUDE.find(([minimo]) => pontuacao >= minimo)?.[1] ?? 'ESTAVEL_N1';
}

export function avaliarSaudeOperacional(janela: IndicadoresDaJanela): SaudeOperacional {
  return classificarRisco(pontuacaoDeRisco(janela));
}

export function saudeOperacionalDaJanela(
  snapshots: readonly SnapshotAvaliado[],
): SaudeOperacional | null {
  if (snapshots.length === 0) {
    return null;
  }

  const media = (valorDe: (snapshot: SnapshotAvaliado) => number) =>
    arredondarMeioParaPar(
      snapshots.reduce((soma, snapshot) => soma + valorDe(snapshot), 0) / snapshots.length,
      CASAS_DAS_MEDIAS,
    );
  const kpis = snapshots.flatMap((snapshot) => snapshot.kpis);

  return avaliarSaudeOperacional({
    mediaOee: media((snapshot) => snapshot.oee),
    mediaDelay: media((snapshot) => snapshot.delay),
    mediaSpeedLoss: media((snapshot) => snapshot.speedLoss),
    mediaWaste: media((snapshot) => snapshot.waste),
    qtdVermelhos: kpis.filter((kpi) => kpi.semaforo === 'VERMELHO').length,
    qtdAmarelos: kpis.filter((kpi) => kpi.semaforo === 'AMARELO').length,
    qtdOverrides: kpis.filter((kpi) => kpi.overrideValor !== null).length,
  });
}

function pontosDoOee(mediaOee: number): number {
  if (mediaOee < 75) {
    return 40;
  }

  if (mediaOee < 85) {
    return 20;
  }

  return mediaOee < 90 ? 5 : 0;
}

function pontosAcimaDe(
  media: number,
  [limiteAlto, pontosAltos]: readonly [number, number],
  [limiteBaixo, pontosBaixos]: readonly [number, number],
): number {
  if (media > limiteAlto) {
    return pontosAltos;
  }

  return media > limiteBaixo ? pontosBaixos : 0;
}
