export interface Caso {
  readonly caminho: string;
  readonly metodo?: 'GET' | 'POST' | 'DELETE';
}

const PLANTAS = Array.from({ length: 12 }, (_, indice) => indice + 1);
const NIVEIS = ['N1', 'N2', 'N3', 'N4', 'N5'];
const TURNOS = ['A', 'B', 'C', 'MANHA', 'TARDE', 'NOITE', 'manha', ' b '];
const STATUS_DE_PIAP = [
  'ABERTO',
  'EM_ANALISE',
  'EM_TRATATIVA',
  'CONCLUIDO',
  'aberto',
  'INEXISTENTE',
];
const TOP3 = ['true', 'false', '1', '0', 'sim', 'nao', 'TRUE', 'talvez'];
const REUNIOES = [
  ...new Set([
    ...[1, 2, 3, 7, 10, 42, 99, 100, 1000, 9999, 19999, 20000],
    ...Array.from({ length: 50 }, (_, indice) => 1 + indice * 397),
  ]),
];

const consulta = (parametros: Record<string, string>): string =>
  new URLSearchParams(parametros).toString();

const reunioes: Caso[] = [
  { caminho: '/api/reunioes' },
  { caminho: '/api/reunioes/' },
  ...PLANTAS.map((planta) => ({ caminho: `/api/reunioes?plantaId=${planta}` })),
  ...NIVEIS.map((nivel) => ({ caminho: `/api/reunioes?nivel=${nivel}` })),
  ...TURNOS.map((turno) => ({ caminho: `/api/reunioes?${consulta({ turno })}` })),
  ...[1, 4, 7, 12].flatMap((planta) =>
    NIVEIS.map((nivel) => ({ caminho: `/api/reunioes?plantaId=${planta}&nivel=${nivel}` })),
  ),
  ...[2, 9].flatMap((planta) =>
    ['A', 'B', 'C'].map((turno) => ({
      caminho: `/api/reunioes?plantaId=${planta}&nivel=N1&turno=${turno}`,
    })),
  ),
  { caminho: '/api/reunioes?nivel=n3' },
  { caminho: `/api/reunioes?${consulta({ nivel: ' N2 ' })}` },
  { caminho: '/api/reunioes?turno=X' },
  { caminho: '/api/reunioes?plantaId=999' },
  { caminho: '/api/reunioes?plantaId=' },
  { caminho: '/api/reunioes?plantaId=abc' },
  { caminho: '/api/reunioes?plantaId=-1' },
  { caminho: '/api/reunioes?plantaId=1.5' },
  { caminho: '/api/reunioes?nivel=N6' },
  { caminho: '/api/reunioes?nivel=N1&nivel=N2' },
  { caminho: '/api/reunioes?plantaId=99999999999' },
  { caminho: '/api/reunioes?plantaId=99999999999999999999' },
];

const dashboard: Caso[] = [
  ...PLANTAS.map((planta) => ({ caminho: `/api/dashboard/${planta}` })),
  ...[1, 6, 12].flatMap((planta) =>
    ['1', '7', '30', '0', '31', 'abc', '-5'].map((dias) => ({
      caminho: `/api/dashboard/${planta}?dias=${dias}`,
    })),
  ),
  { caminho: '/api/dashboard/999' },
  { caminho: '/api/dashboard/0' },
  { caminho: '/api/dashboard/abc' },
  { caminho: '/api/dashboard/-1' },
  { caminho: '/api/dashboard/' },
  { caminho: '/api/dashboard/1/extra' },
  { caminho: '/api/dashboard/99999999999' },
];

const piaps: Caso[] = [
  { caminho: '/api/piaps' },
  ...STATUS_DE_PIAP.map((status) => ({ caminho: `/api/piaps?status=${status}` })),
  ...TOP3.map((top3) => ({ caminho: `/api/piaps?top3=${top3}` })),
  ...['ABERTO', 'CONCLUIDO', 'EM_ANALISE'].flatMap((status) =>
    ['true', 'false'].map((top3) => ({ caminho: `/api/piaps?status=${status}&top3=${top3}` })),
  ),
  { caminho: `/api/piaps?${consulta({ status: 'EM-ANALISE' })}` },
  { caminho: `/api/piaps?${consulta({ status: "ABERTO' OR 1=1" })}` },
  { caminho: `/api/piaps?${consulta({ status: 'a\u00df' })}` },
];

const escalonamentos: Caso[] = [
  { caminho: '/api/escalonamentos' },
  ...NIVEIS.map((nivel) => ({ caminho: `/api/escalonamentos?nivelOrigem=${nivel}` })),
  ...NIVEIS.map((nivel) => ({ caminho: `/api/escalonamentos?nivelDestino=${nivel}` })),
  ...[
    ['N1', 'N2'],
    ['N2', 'N3'],
    ['N3', 'N4'],
    ['N4', 'N5'],
    ['N1', 'N5'],
  ].map(([origem, destino]) => ({
    caminho: `/api/escalonamentos?nivelOrigem=${origem}&nivelDestino=${destino}`,
  })),
  { caminho: '/api/escalonamentos?nivelOrigem=n2' },
  { caminho: '/api/escalonamentos?nivelOrigem=N0' },
  { caminho: '/api/escalonamentos?nivelDestino=X' },
];

const resumos: Caso[] = [
  ...REUNIOES.map((id) => ({ caminho: `/api/reunioes/${id}/resumo` })),
  { caminho: '/api/reunioes/20001/resumo' },
  { caminho: '/api/reunioes/0/resumo' },
  { caminho: '/api/reunioes/abc/resumo' },
  { caminho: '/api/reunioes/-1/resumo' },
  { caminho: '/api/reunioes/1/resumo/' },
  { caminho: '/api/reunioes//resumo' },
  { caminho: '/api/reunioes/1/2/resumo' },
  { caminho: '/api/reunioes/9007199254740993/resumo' },
  { caminho: '/api/reunioes/99999999999999999999/resumo' },
];

const gerais: Caso[] = [
  { caminho: '/health' },
  { caminho: '/nao-existe' },
  { caminho: '/api/reunioes', metodo: 'POST' },
  { caminho: '/api/piaps', metodo: 'DELETE' },
  { caminho: '/api/%zz' },
  { caminho: '/api/reunioes/%zz/resumo' },
];

export const CASOS: readonly Caso[] = [
  ...gerais,
  ...reunioes,
  ...dashboard,
  ...piaps,
  ...escalonamentos,
  ...resumos,
];

export interface CasoDePaginacao {
  readonly caminho: string;
  readonly limite: number;
}

const LIMITES_DE_PAGINA = [1, 5, 100];

export const PAGINACOES: readonly CasoDePaginacao[] = [
  '/api/reunioes',
  '/api/reunioes?plantaId=4',
  '/api/reunioes?nivel=N3',
  '/api/reunioes?plantaId=9&nivel=N1&turno=B',
  '/api/piaps',
  '/api/piaps?status=ABERTO&top3=true',
  '/api/escalonamentos',
  '/api/escalonamentos?nivelOrigem=N2&nivelDestino=N3',
].flatMap((caminho) => LIMITES_DE_PAGINA.map((limite) => ({ caminho, limite })));
