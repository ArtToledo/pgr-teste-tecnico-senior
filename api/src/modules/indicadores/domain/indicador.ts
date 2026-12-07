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

export class Indicador {
  readonly id = 0;
  readonly nome = '';
  readonly unidade = '';
  readonly meta = 0;
  readonly limiteVerde = 0;
  readonly limiteAmarelo = 0;

  static restaurar(_dados: DadosDoIndicador): Indicador {
    throw new Error('Indicador ainda nao implementado');
  }

  get direcao(): DirecaoDoIndicador {
    throw new Error('Indicador ainda nao implementado');
  }

  classificar(_valor: number): CorDoSemaforo {
    throw new Error('Indicador ainda nao implementado');
  }
}
