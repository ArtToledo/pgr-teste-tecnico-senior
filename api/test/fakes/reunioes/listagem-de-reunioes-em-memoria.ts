import {
  type FiltroDaListagemDeReunioes,
  type ListagemDeReunioesPort,
  type ReuniaoDaListagem,
} from '@/modules/reunioes/application';

export class ListagemDeReunioesEmMemoria implements ListagemDeReunioesPort {
  ultimoFiltro: FiltroDaListagemDeReunioes | null = null;

  constructor(private readonly reunioes: readonly ReuniaoDaListagem[] = []) {}

  listar(filtro: FiltroDaListagemDeReunioes): Promise<readonly ReuniaoDaListagem[]> {
    this.ultimoFiltro = filtro;

    const encontradas = this.reunioes
      .filter((reuniao) => filtro.plantaId === null || reuniao.plantaId === filtro.plantaId)
      .filter((reuniao) => filtro.nivel === null || reuniao.nivel === filtro.nivel)
      .filter(
        (reuniao) =>
          filtro.turno === null ||
          (reuniao.inicio !== null && filtro.turno.contemHora(reuniao.inicio.getUTCHours())),
      )
      .filter((reuniao) => filtro.aposId === null || reuniao.id > BigInt(filtro.aposId))
      .toSorted((uma, outra) => (uma.id < outra.id ? -1 : 1))
      .slice(0, filtro.quantidade);

    return Promise.resolve(encontradas);
  }
}
