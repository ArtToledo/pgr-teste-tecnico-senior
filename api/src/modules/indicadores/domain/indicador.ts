export type CorDoSemaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';

export type DirecaoDoIndicador = 'MAIOR_E_MELHOR' | 'MENOR_E_MELHOR';

export interface DadosDoIndicador {
  readonly id: number;
  readonly nome: string;
  readonly unidade: string | null;
  readonly meta: number | null;
  readonly limiteVerde: number | null;
  readonly limiteAmarelo: number | null;
}

const INDICADORES_EM_QUE_MAIOR_E_MELHOR: ReadonlySet<string> = new Set(['OEE']);
const UNIDADE_PADRAO = '%';

export class Indicador {
  private constructor(
    readonly id: number,
    readonly nome: string,
    readonly unidade: string,
    readonly meta: number,
    readonly limiteVerde: number,
    readonly limiteAmarelo: number,
  ) {}

  static restaurar(dados: DadosDoIndicador): Indicador {
    return new Indicador(
      dados.id,
      dados.nome,
      dados.unidade ?? UNIDADE_PADRAO,
      dados.meta ?? 0,
      dados.limiteVerde ?? 0,
      dados.limiteAmarelo ?? 0,
    );
  }

  get direcao(): DirecaoDoIndicador {
    return INDICADORES_EM_QUE_MAIOR_E_MELHOR.has(this.nome) ? 'MAIOR_E_MELHOR' : 'MENOR_E_MELHOR';
  }

  classificar(valor: number): CorDoSemaforo {
    const atinge =
      this.direcao === 'MAIOR_E_MELHOR'
        ? (limite: number) => valor >= limite
        : (limite: number) => valor <= limite;

    if (atinge(this.limiteVerde)) {
      return 'VERDE';
    }

    return atinge(this.limiteAmarelo) ? 'AMARELO' : 'VERMELHO';
  }
}
