import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { ContextoDaRequisicao } from './contexto-da-requisicao';

@Injectable()
export class MedicaoDaRequisicaoInterceptor implements NestInterceptor {
  constructor(private readonly contexto: ContextoDaRequisicao) {}

  intercept(_execucao: ExecutionContext, proximo: CallHandler): Observable<unknown> {
    return new Observable((assinante) =>
      this.contexto.executar(() => proximo.handle().subscribe(assinante)),
    );
  }
}
