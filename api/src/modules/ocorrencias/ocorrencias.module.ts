import { Module } from '@nestjs/common';
import {
  CONSULTA_DE_ESCALONAMENTOS,
  CONSULTA_DE_PIAPS,
  ListarEscalonamentos,
  ListarPiaps,
} from './application';
import {
  ConsultaDeEscalonamentosPrisma,
  ConsultaDePiapsPrisma,
  OcorrenciasController,
} from './infrastructure';

@Module({
  controllers: [OcorrenciasController],
  providers: [
    ListarPiaps,
    ListarEscalonamentos,
    { provide: CONSULTA_DE_PIAPS, useClass: ConsultaDePiapsPrisma },
    { provide: CONSULTA_DE_ESCALONAMENTOS, useClass: ConsultaDeEscalonamentosPrisma },
  ],
})
export class OcorrenciasModule {}
