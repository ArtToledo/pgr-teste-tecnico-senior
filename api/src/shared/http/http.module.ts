import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MEDIDOR_DA_REQUISICAO } from '@/shared/application';
import { ContextoDaRequisicao } from './contexto-da-requisicao';
import { MedicaoDaRequisicaoInterceptor } from './medicao-da-requisicao.interceptor';

@Global()
@Module({
  providers: [
    { provide: ContextoDaRequisicao, useValue: new ContextoDaRequisicao() },
    { provide: MEDIDOR_DA_REQUISICAO, useExisting: ContextoDaRequisicao },
    { provide: APP_INTERCEPTOR, useClass: MedicaoDaRequisicaoInterceptor },
  ],
  exports: [ContextoDaRequisicao, MEDIDOR_DA_REQUISICAO],
})
export class HttpModule {}
