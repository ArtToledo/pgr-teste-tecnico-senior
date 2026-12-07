import { CASOS, type Caso, type CasoDePaginacao, PAGINACOES } from './casos';
import { compararComLegado, normalizarCaminho, type Divergencia } from './comparar';
import {
  DIVERGENCIAS_DECLARADAS,
  DIVERGENCIAS_SEM_CASO_COMPARAVEL,
  type DivergenciaDeclarada,
  LISTAS_SEM_ORDEM_NO_LEGADO,
} from './divergencias-declaradas';

const URL_DO_LEGADO = process.env.LEGADO_URL ?? 'http://localhost:3300';
const URL_DA_API = process.env.API_URL ?? 'http://localhost:3000';

interface PaginaDaApi {
  readonly itens: readonly unknown[];
  readonly proximo_cursor: number | null;
}

interface Resposta {
  readonly status: number;
  readonly corpo: unknown;
}

const declaradasEncontradas = new Map<DivergenciaDeclarada, Set<string>>();

async function requisitar(base: string, caso: Caso): Promise<Resposta> {
  const resposta = await fetch(`${base}${caso.caminho}`, { method: caso.metodo ?? 'GET' });

  return { status: resposta.status, corpo: await resposta.json() };
}

function declaracaoDe(caso: Caso, divergencia: Divergencia): DivergenciaDeclarada | undefined {
  const campo = normalizarCaminho(divergencia.caminho);

  return DIVERGENCIAS_DECLARADAS.find(
    (declarada) =>
      declarada.requisicao.test(caso.caminho) &&
      declarada.campo.test(campo) &&
      (declarada.quando === undefined ||
        (divergencia.contexto !== undefined && declarada.quando(divergencia.contexto))),
  );
}

async function itensPaginados(caso: CasoDePaginacao, quantidade: number): Promise<unknown[]> {
  const separador = caso.caminho.includes('?') ? '&' : '?';
  const itens: unknown[] = [];
  let cursor: number | null = null;

  do {
    const pagina = `${caso.caminho}${separador}limite=${caso.limite}${cursor === null ? '' : `&cursor=${cursor}`}`;
    const { itens: daPagina, proximo_cursor } = (await (
      await fetch(`${URL_DA_API}${pagina}`)
    ).json()) as PaginaDaApi;
    itens.push(...daPagina);
    cursor = proximo_cursor;
  } while (cursor !== null && itens.length < quantidade);

  return itens.slice(0, quantidade);
}

describe('paridade com o legado no mesmo banco', () => {
  afterAll(() => {
    const linhas = DIVERGENCIAS_DECLARADAS.map((declarada) => {
      const casos = declaradasEncontradas.get(declarada)?.size ?? 0;
      return `  ${String(casos).padStart(3)} caso(s): ${declarada.motivo}`;
    });

    const semCaso = DIVERGENCIAS_SEM_CASO_COMPARAVEL.map((motivo) => `    sem caso: ${motivo}`);

    process.stdout.write(
      `\n${CASOS.length} casos comparados e ${PAGINACOES.length} paginacoes emendadas. Divergencias declaradas:\n${[...linhas, ...semCaso].join('\n')}\n`,
    );
  });

  it.each(CASOS.map((caso) => [`${caso.metodo ?? 'GET'} ${caso.caminho}`, caso] as const))(
    '%s',
    async (_nome, caso) => {
      const [legado, novo] = await Promise.all([
        requisitar(URL_DO_LEGADO, caso),
        requisitar(URL_DA_API, caso),
      ]);

      const divergencias = [
        ...compararComLegado(legado.status, novo.status, {}, '$status'),
        ...compararComLegado(legado.corpo, novo.corpo, {
          listasSemOrdem: LISTAS_SEM_ORDEM_NO_LEGADO,
        }),
      ];

      const naoDeclaradas = divergencias.filter((divergencia) => {
        const declarada = declaracaoDe(caso, divergencia);

        if (declarada) {
          const casos = declaradasEncontradas.get(declarada) ?? new Set<string>();
          declaradasEncontradas.set(declarada, casos.add(caso.caminho));
        }

        return declarada === undefined;
      });

      expect(naoDeclaradas).toEqual([]);
    },
  );

  it.each(
    PAGINACOES.map((caso) => [`${caso.caminho} em paginas de ${caso.limite}`, caso] as const),
  )(
    '%s: as paginas da API, emendadas pelo cursor, repetem a unica pagina do legado',
    async (_nome, caso) => {
      const legado = (await (await fetch(`${URL_DO_LEGADO}${caso.caminho}`)).json()) as {
        itens: unknown[];
      };
      const itensDaApi = await itensPaginados(caso, legado.itens.length);

      const naoDeclaradas = compararComLegado(legado.itens, itensDaApi, {}, '$.itens').filter(
        (divergencia) => declaracaoDe(caso, divergencia) === undefined,
      );

      expect(legado.itens.length).toBeGreaterThan(0);
      expect(naoDeclaradas).toEqual([]);
    },
  );
});
