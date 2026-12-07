import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  type ParametrosDaListagemDeReunioes,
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
    @Query() parametros: ParametrosDaListagemDeReunioes,
  ): Promise<RespostaPaginada<ItemDaListagemDeReunioes>> {
    return this.listarReunioes.execute(parametros);
  }

  @Get(':id/resumo')
  resumir(@Param('id') reuniaoId: string): Promise<ResumoDaReuniaoApresentado> {
    return this.resumirReuniao.execute(reuniaoId);
  }
}
