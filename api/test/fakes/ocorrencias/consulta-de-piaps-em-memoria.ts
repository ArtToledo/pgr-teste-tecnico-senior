import {
  type ConsultaDePiapsPort,
  type FiltroDePiaps,
  type PiapComCadeia,
} from '@/modules/ocorrencias/application';

export class ConsultaDePiapsEmMemoria implements ConsultaDePiapsPort {
  readonly filtrosRecebidos: FiltroDePiaps[] = [];

  constructor(private readonly piaps: readonly PiapComCadeia[] = []) {}

  get ultimoFiltro(): FiltroDePiaps | undefined {
    return this.filtrosRecebidos.at(-1);
  }

  listar(filtro: FiltroDePiaps): Promise<readonly PiapComCadeia[]> {
    this.filtrosRecebidos.push(filtro);

    const encontrados = this.piaps
      .filter((piap) => filtro.status === undefined || piap.status?.toUpperCase() === filtro.status)
      .filter((piap) => filtro.top3 === undefined || piap.top3 === filtro.top3)
      .filter((piap) => filtro.cursor === null || piap.id > BigInt(filtro.cursor))
      .sort((a, b) => Number(a.id - b.id))
      .slice(0, filtro.quantidade);

    return Promise.resolve(encontrados);
  }
}
