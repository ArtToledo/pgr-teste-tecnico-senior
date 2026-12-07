import { Inject, Injectable } from '@nestjs/common';
import { ErroDeReuniaoInexistente } from '@/modules/reunioes/domain';
import {
  ErroDeParametroInvalido,
  lerIdentificador,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
} from '@/shared/application';
import {
  apresentarResumoDaReuniao,
  type ResumoDaReuniaoApresentado,
} from './resumo-da-reuniao.presenter';
import { RESUMO_DA_REUNIAO, type ResumoDaReuniaoPort } from './resumo-da-reuniao.port';

@Injectable()
export class ResumirReuniaoUseCase {
  constructor(
    @Inject(RESUMO_DA_REUNIAO) private readonly resumo: ResumoDaReuniaoPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  async execute(reuniaoIdInformado: unknown): Promise<ResumoDaReuniaoApresentado> {
    const reuniaoId = lerIdentificador(
      reuniaoIdInformado,
      () => new ErroDeParametroInvalido('ID de reunião inválido'),
    );
    const dados = await this.resumo.buscar(reuniaoId);

    if (!dados) {
      throw new ErroDeReuniaoInexistente();
    }

    return apresentarResumoDaReuniao(dados, this.medidor.medir());
  }
}
