import { CASOS, type Caso } from './casos';
import { compararComLegado, normalizarCaminho, type Divergencia } from './comparar';
import {
  DIVERGENCIAS_DECLARADAS,
  type DivergenciaDeclarada,
  LISTAS_SEM_ORDEM_NO_LEGADO,
} from './divergencias-declaradas';

const URL_DO_LEGADO = process.env.LEGADO_URL ?? 'http://localhost:3300';
const URL_DA_API = process.env.API_URL ?? 'http://localhost:3000';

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

describe('paridade com o legado no mesmo banco', () => {
  afterAll(() => {
    const linhas = DIVERGENCIAS_DECLARADAS.map((declarada) => {
      const casos = declaradasEncontradas.get(declarada)?.size ?? 0;
      return `  ${String(casos).padStart(3)} caso(s): ${declarada.motivo}`;
    });

    process.stdout.write(
      `\n${CASOS.length} casos comparados. Divergencias declaradas:\n${linhas.join('\n')}\n`,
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
});
