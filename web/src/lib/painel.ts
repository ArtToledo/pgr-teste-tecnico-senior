import type { KpiMedido, Snapshot } from '../api/contrato';

export interface CampoDoSnapshot {
  chave: 'delay' | 'speed_loss' | 'waste' | 'oee';
  nome: string;
}

export const CAMPOS_DO_SNAPSHOT: readonly CampoDoSnapshot[] = [
  { chave: 'delay', nome: 'Delay' },
  { chave: 'speed_loss', nome: 'Speed Loss' },
  { chave: 'waste', nome: 'Waste' },
  { chave: 'oee', nome: 'OEE' },
];

export const UNIDADE_DO_SNAPSHOT = '%';

export interface PontoSerie {
  periodo: string;
  valor: number;
}

export interface LeituraKpi {
  definicao: CampoDoSnapshot;
  valorAtual: number;
  serie: PontoSerie[];
}

export function lerKpis(snapshotsDaApi: readonly Snapshot[]): LeituraKpi[] {
  const [atual] = snapshotsDaApi;
  if (atual === undefined) return [];
  const doMaisAntigo = [...snapshotsDaApi].reverse();

  return CAMPOS_DO_SNAPSHOT.map((definicao) => ({
    definicao,
    valorAtual: atual[definicao.chave],
    serie: doMaisAntigo.map((snapshot) => ({
      periodo: snapshot.periodo,
      valor: snapshot[definicao.chave],
    })),
  }));
}

export interface MedicoesDoDia {
  periodo: string;
  medicoes: KpiMedido[];
}

export function medicoesPorDia(snapshotsDaApi: readonly Snapshot[]): MedicoesDoDia[] {
  const dias = new Map<string, KpiMedido[]>();
  for (const snapshot of snapshotsDaApi) {
    if (!dias.has(snapshot.periodo)) dias.set(snapshot.periodo, snapshot.kpis);
  }

  return [...dias].map(([periodo, medicoes]) => ({ periodo, medicoes }));
}
