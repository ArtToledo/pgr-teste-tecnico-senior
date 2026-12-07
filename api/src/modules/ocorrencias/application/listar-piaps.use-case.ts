import { Inject, Injectable } from '@nestjs/common';
import {
  type ConsultaPaginada,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
  type RespostaPaginada,
} from '@/shared/application';
import { CONSULTA_DE_PIAPS, type ConsultaDePiapsPort } from './consulta-de-piaps.port';
import { type PiapApresentado } from './piap.presenter';

export const LIMITE_PADRAO_DE_PIAPS = 12;

export interface ParametrosDaListagemDePiaps extends ConsultaPaginada {
  readonly status?: unknown;
  readonly top3?: unknown;
}

@Injectable()
export class ListarPiaps {
  constructor(
    @Inject(CONSULTA_DE_PIAPS) readonly consulta: ConsultaDePiapsPort,
    @Inject(MEDIDOR_DA_REQUISICAO) readonly medidor: MedidorDaRequisicao,
  ) {}

  execute(_parametros: ParametrosDaListagemDePiaps): Promise<RespostaPaginada<PiapApresentado>> {
    throw new Error('ListarPiaps ainda nao implementado');
  }
}
