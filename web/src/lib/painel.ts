import type { KpiMedido, Snapshot } from '../api/contrato';

export interface DefinicaoKpi {
  chave: 'delay' | 'speed_loss' | 'waste' | 'oee';
  nome: string;
  maiorEhMelhor: boolean;
}

export const KPIS: readonly DefinicaoKpi[] = [
  { chave: 'delay', nome: 'Delay', maiorEhMelhor: false },
  { chave: 'speed_loss', nome: 'Speed Loss', maiorEhMelhor: false },
  { chave: 'waste', nome: 'Waste', maiorEhMelhor: false },
  { chave: 'oee', nome: 'OEE', maiorEhMelhor: true },
];

export interface PontoSerie {
  periodo: string;
  valor: number;
}

export interface LeituraKpi {
  definicao: DefinicaoKpi;
  valorAtual: number;
  periodoAtual: string;
  ultimaMedicao: KpiMedido | undefined;
  serie: PontoSerie[];
}

function emOrdemCronologica(snapshots: readonly Snapshot[]): Snapshot[] {
  return [...snapshots].sort((a, b) =>
    a.periodo === b.periodo ? a.id - b.id : a.periodo.localeCompare(b.periodo),
  );
}

function ultimaMedicaoDe(cronologia: readonly Snapshot[], nome: string): KpiMedido | undefined {
  for (const snapshot of [...cronologia].reverse()) {
    const medicoes = snapshot.kpis.filter((kpi) => kpi.nome === nome);
    if (medicoes.length > 0) {
      return medicoes.reduce((maisRecente, kpi) =>
        kpi.medicao_id > maisRecente.medicao_id ? kpi : maisRecente,
      );
    }
  }

  return undefined;
}

export function lerKpis(snapshots: readonly Snapshot[]): LeituraKpi[] {
  const cronologia = emOrdemCronologica(snapshots);
  const atual = cronologia.at(-1);
  if (atual === undefined) return [];

  return KPIS.map((definicao) => ({
    definicao,
    valorAtual: atual[definicao.chave],
    periodoAtual: atual.periodo,
    ultimaMedicao: ultimaMedicaoDe(cronologia, definicao.nome),
    serie: cronologia.map((snapshot) => ({
      periodo: snapshot.periodo,
      valor: snapshot[definicao.chave],
    })),
  }));
}

export interface MedicoesDoDia {
  periodo: string;
  medicoes: KpiMedido[];
}

export function medicoesPorDia(snapshots: readonly Snapshot[]): MedicoesDoDia[] {
  throw new Error(`medicoesPorDia ainda nao implementado (${snapshots.length})`);
}

export function snapshotMaisRecente(snapshots: readonly Snapshot[]): Snapshot | undefined {
  return emOrdemCronologica(snapshots).at(-1);
}
