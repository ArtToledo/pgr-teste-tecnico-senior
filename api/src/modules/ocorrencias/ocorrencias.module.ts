import { Module } from '@nestjs/common';
import {
  CONSULTA_DE_ESCALONAMENTOS,
  CONSULTA_DE_PIAPS,
  ListarEscalonamentosUseCase,
  ListarPiapsUseCase,
} from './application';
import {
  ConsultaDeEscalonamentosPrisma,
  ConsultaDePiapsPrisma,
  OcorrenciasController,
} from './infrastructure';

@Module({
  controllers: [OcorrenciasController],
  providers: [
    ListarPiapsUseCase,
    ListarEscalonamentosUseCase,
    { provide: CONSULTA_DE_PIAPS, useClass: ConsultaDePiapsPrisma },
    { provide: CONSULTA_DE_ESCALONAMENTOS, useClass: ConsultaDeEscalonamentosPrisma },
  ],
})
export class OcorrenciasModule {}
