import {
  type ConsultaDeEscalonamentosPort,
  type EloDaCadeia,
  type EscalonamentoDaTrilha,
  type FiltroDeEscalonamentos,
  type TrilhaDeEscalonamentos,
} from '@/modules/ocorrencias/application';

export class ConsultaDeEscalonamentosEmMemoria implements ConsultaDeEscalonamentosPort {
  readonly filtrosRecebidos: FiltroDeEscalonamentos[] = [];

  constructor(
    private readonly escalonamentos: readonly EscalonamentoDaTrilha[] = [],
    private readonly anteriores: readonly EloDaCadeia[] = [],
  ) {}

  get ultimoFiltro(): FiltroDeEscalonamentos | undefined {
    return this.filtrosRecebidos.at(-1);
  }

  listar(filtro: FiltroDeEscalonamentos): Promise<TrilhaDeEscalonamentos> {
    this.filtrosRecebidos.push(filtro);

    const encontrados = this.escalonamentos
      .filter((item) => filtro.nivelOrigem === undefined || item.nivelOrigem === filtro.nivelOrigem)
      .filter(
        (item) => filtro.nivelDestino === undefined || item.nivelDestino === filtro.nivelDestino,
      )
      .filter((item) => filtro.cursor === null || item.id > BigInt(filtro.cursor))
      .sort((a, b) => Number(a.id - b.id))
      .slice(0, filtro.quantidade);

    return Promise.resolve({ escalonamentos: encontrados, anteriores: this.anteriores });
  }
}
