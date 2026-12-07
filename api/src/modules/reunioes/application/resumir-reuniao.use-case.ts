import { Inject, Injectable } from '@nestjs/common';
import { MEDIDOR_DA_REQUISICAO, type MedidorDaRequisicao } from '@/shared/application';
import { type ResumoDaReuniaoApresentado } from './resumo-da-reuniao.presenter';
import { RESUMO_DA_REUNIAO, type ResumoDaReuniaoPort } from './resumo-da-reuniao.port';

@Injectable()
export class ResumirReuniaoUseCase {
  constructor(
    @Inject(RESUMO_DA_REUNIAO) private readonly resumo: ResumoDaReuniaoPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  execute(_reuniaoIdInformado: unknown): Promise<ResumoDaReuniaoApresentado> {
    void this.resumo;
    void this.medidor;
    throw new Error('nao implementado');
  }
}
