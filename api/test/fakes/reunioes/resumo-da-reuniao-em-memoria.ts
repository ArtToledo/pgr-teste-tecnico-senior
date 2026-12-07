import {
  type DadosDoResumoDaReuniao,
  type ResumoDaReuniaoPort,
} from '@/modules/reunioes/application';

export class ResumoDaReuniaoEmMemoria implements ResumoDaReuniaoPort {
  constructor(private readonly resumos: readonly DadosDoResumoDaReuniao[] = []) {}

  buscar(reuniaoId: number): Promise<DadosDoResumoDaReuniao | null> {
    return Promise.resolve(
      this.resumos.find((resumo) => resumo.reuniao.id === BigInt(reuniaoId)) ?? null,
    );
  }
}
