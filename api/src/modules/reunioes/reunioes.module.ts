import { Module } from '@nestjs/common';
import {
  LISTAGEM_DE_REUNIOES,
  ListarReunioesUseCase,
  RESUMO_DA_REUNIAO,
  ResumirReuniaoUseCase,
} from './application';
import {
  PrismaListagemDeReunioes,
  PrismaResumoDaReuniao,
  ReunioesController,
} from './infrastructure';

@Module({
  controllers: [ReunioesController],
  providers: [
    ListarReunioesUseCase,
    ResumirReuniaoUseCase,
    { provide: LISTAGEM_DE_REUNIOES, useClass: PrismaListagemDeReunioes },
    { provide: RESUMO_DA_REUNIAO, useClass: PrismaResumoDaReuniao },
  ],
})
export class ReunioesModule {}
