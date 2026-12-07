import { Module } from '@nestjs/common';
import {
  LISTAGEM_DE_REUNIOES,
  ListarReunioesUseCase,
  RESUMO_DA_REUNIAO,
  ResumirReuniaoUseCase,
} from './application';
import {
  ListagemDeReunioesPrisma,
  ResumoDaReuniaoPrisma,
  ReunioesController,
} from './infrastructure';

@Module({
  controllers: [ReunioesController],
  providers: [
    ListarReunioesUseCase,
    ResumirReuniaoUseCase,
    { provide: LISTAGEM_DE_REUNIOES, useClass: ListagemDeReunioesPrisma },
    { provide: RESUMO_DA_REUNIAO, useClass: ResumoDaReuniaoPrisma },
  ],
})
export class ReunioesModule {}
