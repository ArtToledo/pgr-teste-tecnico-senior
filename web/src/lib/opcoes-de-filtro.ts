import { rotuloStatus } from './rotulos';

export interface OpcaoDeFiltro<V extends string = string> {
  valor: V;
  texto: string;
}

export const NIVEIS = ['N1', 'N2', 'N3', 'N4', 'N5'] as const;
export type Nivel = (typeof NIVEIS)[number];

export const OPCOES_DE_NIVEL: readonly OpcaoDeFiltro<Nivel>[] = NIVEIS.map((nivel) => ({
  valor: nivel,
  texto: nivel,
}));

export const OPCOES_DE_TURNO = [
  { valor: 'A', texto: 'Turno A · manhã' },
  { valor: 'B', texto: 'Turno B · tarde' },
  { valor: 'C', texto: 'Turno C · noite' },
] as const satisfies readonly OpcaoDeFiltro[];
export type Turno = (typeof OPCOES_DE_TURNO)[number]['valor'];

export const OPCOES_DE_STATUS_DO_PIAP: readonly OpcaoDeFiltro[] = [
  'ABERTO',
  'EM_ANALISE',
  'EM_TRATATIVA',
  'CONCLUIDO',
].map((status) => ({ valor: status, texto: rotuloStatus(status).texto }));

export const OPCOES_DE_TOP3: readonly OpcaoDeFiltro<'true' | 'false'>[] = [
  { valor: 'true', texto: 'Somente top 3' },
  { valor: 'false', texto: 'Fora do top 3' },
];

export const JANELAS_DE_SNAPSHOTS: readonly number[] = [1, 5, 10, 15, 20, 30];

export const OPCOES_DE_JANELA: readonly OpcaoDeFiltro[] = [
  { valor: '', texto: 'Padrão da API' },
  ...JANELAS_DE_SNAPSHOTS.map((janela) => ({
    valor: String(janela),
    texto: janela === 1 ? 'Último snapshot' : `Últimos ${janela} snapshots`,
  })),
];

export const LIMITES_DE_PAGINA: readonly number[] = [10, 25, 50, 100];

export const OPCOES_DE_LIMITE: readonly OpcaoDeFiltro[] = [
  { valor: '', texto: 'Padrão da API' },
  ...LIMITES_DE_PAGINA.map((limite) => ({ valor: String(limite), texto: String(limite) })),
];

export function lerOpcao<V extends string>(
  texto: string | null | undefined,
  opcoes: readonly OpcaoDeFiltro<V>[],
): V | undefined {
  const limpo = texto?.trim().toUpperCase();

  return opcoes.find((opcao) => opcao.valor.toUpperCase() === limpo)?.valor;
}

export function comOpcaoTodos(opcoes: readonly OpcaoDeFiltro[], texto = 'Todos'): OpcaoDeFiltro[] {
  return [{ valor: '', texto }, ...opcoes];
}
