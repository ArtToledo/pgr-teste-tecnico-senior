import { Module } from '@nestjs/common';
import { CONSULTA_DE_PIAPS, ListarPiaps } from './application';
import { ConsultaDePiapsPrisma, OcorrenciasController } from './infrastructure';

@Module({
  controllers: [OcorrenciasController],
  providers: [ListarPiaps, { provide: CONSULTA_DE_PIAPS, useClass: ConsultaDePiapsPrisma }],
})
export class OcorrenciasModule {}
