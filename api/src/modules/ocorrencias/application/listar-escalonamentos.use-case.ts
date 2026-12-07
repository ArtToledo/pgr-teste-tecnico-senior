import { Inject, Injectable } from '@nestjs/common';
import {
  type ConsultaPaginada,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
  type RespostaPaginada,
} from '@/shared/application';
import {
  CONSULTA_DE_ESCALONAMENTOS,
  type ConsultaDeEscalonamentosPort,
} from './consulta-de-escalonamentos.port';
import { type EscalonamentoApresentado } from './escalonamento.presenter';

export const LIMITE_PADRAO_DE_ESCALONAMENTOS = 15;

export interface ParametrosDaListagemDeEscalonamentos extends ConsultaPaginada {
  readonly nivelOrigem?: unknown;
  readonly nivelDestino?: unknown;
}

@Injectable()
export class ListarEscalonamentos {
  constructor(
    @Inject(CONSULTA_DE_ESCALONAMENTOS) readonly consulta: ConsultaDeEscalonamentosPort,
    @Inject(MEDIDOR_DA_REQUISICAO) readonly medidor: MedidorDaRequisicao,
  ) {}

  execute(
    _parametros: ParametrosDaListagemDeEscalonamentos,
  ): Promise<RespostaPaginada<EscalonamentoApresentado>> {
    throw new Error('ListarEscalonamentos ainda nao implementado');
  }
}
