export interface Divergencia {
  readonly caminho: string;
  readonly motivo: string;
  readonly legado?: unknown;
  readonly novo?: unknown;
  readonly contexto?: Readonly<Record<string, unknown>>;
}

export interface OpcoesDaComparacao {
  readonly listasSemOrdem?: readonly string[];
}

export const CAMPOS_DE_MEDICAO = new Set(['tempo_ms', 'consultas_sql']);

type Objeto = Record<string, unknown>;

const ehObjeto = (valor: unknown): valor is Objeto =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const CHAVES_DE_IDENTIDADE = ['id', 'pilar_id', 'pessoa_id', 'criado_em'];

export function compararComLegado(
  legado: unknown,
  novo: unknown,
  opcoes: OpcoesDaComparacao = {},
  caminho = '$',
): Divergencia[] {
  if (Array.isArray(legado)) {
    return compararListas(legado, novo, opcoes, caminho);
  }

  if (ehObjeto(legado)) {
    return compararObjetos(legado, novo, opcoes, caminho);
  }

  if (typeof legado !== typeof novo || legado !== novo) {
    return [{ caminho, motivo: 'valor diferente', legado, novo }];
  }

  return [];
}

export function normalizarCaminho(caminho: string): string {
  return caminho.replace(/\[\d+\]/g, '[*]');
}

function compararListas(
  legado: unknown[],
  novo: unknown,
  opcoes: OpcoesDaComparacao,
  caminho: string,
): Divergencia[] {
  if (!Array.isArray(novo)) {
    return [{ caminho, motivo: 'tipo diferente', legado, novo }];
  }

  if (legado.length !== novo.length) {
    return [{ caminho, motivo: 'tamanho diferente', legado: legado.length, novo: novo.length }];
  }

  const semOrdem = opcoes.listasSemOrdem?.includes(normalizarCaminho(caminho)) ?? false;
  const doLegado = semOrdem ? ordenarPorIdentidade(legado) : legado;
  const doNovo = semOrdem ? ordenarPorIdentidade(novo) : novo;

  return doLegado.flatMap((item, indice) =>
    compararComLegado(item, doNovo[indice], opcoes, `${caminho}[${indice}]`),
  );
}

function ordenarPorIdentidade(lista: readonly unknown[]): unknown[] {
  return [...lista].sort((a, b) => {
    const [primeira, segunda] = [identidade(a), identidade(b)];
    return primeira < segunda ? -1 : primeira > segunda ? 1 : 0;
  });
}

function identidade(item: unknown): string {
  if (!ehObjeto(item)) {
    return JSON.stringify(item);
  }

  const chave = CHAVES_DE_IDENTIDADE.find((campo) => campo in item);

  return chave === undefined ? JSON.stringify(item) : String(item[chave]).padStart(20, '0');
}

function compararObjetos(
  legado: Objeto,
  novo: unknown,
  opcoes: OpcoesDaComparacao,
  caminho: string,
): Divergencia[] {
  if (!ehObjeto(novo)) {
    return [{ caminho, motivo: 'tipo diferente', legado, novo }];
  }

  const camposDoLegado = Object.keys(legado).filter((campo) => !CAMPOS_DE_MEDICAO.has(campo));
  const divergencias: Divergencia[] = [];

  for (const campo of camposDoLegado) {
    if (!(campo in novo)) {
      divergencias.push({
        caminho: `${caminho}.${campo}`,
        motivo: 'campo ausente',
        legado: legado[campo],
        contexto: legado,
      });
    } else {
      divergencias.push(
        ...compararComLegado(legado[campo], novo[campo], opcoes, `${caminho}.${campo}`).map(
          (divergencia) => ({ ...divergencia, contexto: divergencia.contexto ?? legado }),
        ),
      );
    }
  }

  const camposDoNovo = Object.keys(novo).filter((campo) => !CAMPOS_DE_MEDICAO.has(campo));
  const ordemEsperada = camposDoLegado.filter((campo) => campo in novo);
  const prefixoDoNovo = camposDoNovo.slice(0, ordemEsperada.length);

  if (prefixoDoNovo.join(',') !== ordemEsperada.join(',')) {
    divergencias.push({
      caminho,
      motivo: 'ordem dos campos diferente ou campo aditivo antes dos do legado',
      legado: ordemEsperada,
      novo: camposDoNovo,
    });
  }

  return divergencias;
}
