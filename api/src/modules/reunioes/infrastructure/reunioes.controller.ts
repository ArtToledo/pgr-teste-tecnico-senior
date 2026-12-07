import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  type ConsultaDaListagemDeReunioes,
  type ItemDaListagemDeReunioes,
  ListarReunioesUseCase,
  ResumirReuniaoUseCase,
  type ResumoDaReuniaoApresentado,
} from '@/modules/reunioes/application';
import { type RespostaPaginada } from '@/shared/application';

@Controller('api/reunioes')
export class ReunioesController {
  constructor(
    private readonly listarReunioes: ListarReunioesUseCase,
    private readonly resumirReuniao: ResumirReuniaoUseCase,
  ) {}

  @Get()
  listar(
    @Query() consulta: ConsultaDaListagemDeReunioes,
  ): Promise<RespostaPaginada<ItemDaListagemDeReunioes>> {
    return this.listarReunioes.execute(consulta);
  }

  @Get(':id/resumo')
  resumir(@Param('id') reuniaoId: string): Promise<ResumoDaReuniaoApresentado> {
    return this.resumirReuniao.execute(reuniaoId);
  }
}
