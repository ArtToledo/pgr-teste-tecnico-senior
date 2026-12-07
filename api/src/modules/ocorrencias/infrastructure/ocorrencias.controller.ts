import { Controller, Get, Query } from '@nestjs/common';
import {
  type EscalonamentoApresentado,
  ListarEscalonamentosUseCase,
  ListarPiapsUseCase,
  type ParametrosDaListagemDeEscalonamentos,
  type ParametrosDaListagemDePiaps,
  type PiapApresentado,
} from '@/modules/ocorrencias/application';
import { type RespostaPaginada } from '@/shared/application';

@Controller('api')
export class OcorrenciasController {
  constructor(
    private readonly listarPiaps: ListarPiapsUseCase,
    private readonly listarEscalonamentos: ListarEscalonamentosUseCase,
  ) {}

  @Get('piaps')
  piaps(
    @Query() parametros: ParametrosDaListagemDePiaps,
  ): Promise<RespostaPaginada<PiapApresentado>> {
    return this.listarPiaps.execute(parametros);
  }

  @Get('escalonamentos')
  escalonamentos(
    @Query() parametros: ParametrosDaListagemDeEscalonamentos,
  ): Promise<RespostaPaginada<EscalonamentoApresentado>> {
    return this.listarEscalonamentos.execute(parametros);
  }
}
