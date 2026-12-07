import { Controller, Get, Query } from '@nestjs/common';
import {
  ListarPiaps,
  type ParametrosDaListagemDePiaps,
  type PiapApresentado,
} from '@/modules/ocorrencias/application';
import { type RespostaPaginada } from '@/shared/application';

@Controller('api')
export class OcorrenciasController {
  constructor(private readonly listarPiaps: ListarPiaps) {}

  @Get('piaps')
  piaps(
    @Query() parametros: ParametrosDaListagemDePiaps,
  ): Promise<RespostaPaginada<PiapApresentado>> {
    return this.listarPiaps.execute(parametros);
  }
}
