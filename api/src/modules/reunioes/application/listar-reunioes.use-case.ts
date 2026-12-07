import { Inject, Injectable } from '@nestjs/common';
import {
  type ConsultaPaginada,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
  type RespostaPaginada,
} from '@/shared/application';
import { LISTAGEM_DE_REUNIOES, type ListagemDeReunioesPort } from './listagem-de-reunioes.port';
import { type ItemDaListagemDeReunioes } from './reuniao-da-listagem.presenter';

export const LIMITE_PADRAO_DE_REUNIOES = 12;

export interface ConsultaDaListagemDeReunioes extends ConsultaPaginada {
  readonly plantaId?: unknown;
  readonly nivel?: unknown;
  readonly turno?: unknown;
}

@Injectable()
export class ListarReunioesUseCase {
  constructor(
    @Inject(LISTAGEM_DE_REUNIOES) private readonly listagem: ListagemDeReunioesPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  execute(
    _consulta: ConsultaDaListagemDeReunioes,
  ): Promise<RespostaPaginada<ItemDaListagemDeReunioes>> {
    void this.listagem;
    void this.medidor;
    throw new Error('nao implementado');
  }
}
