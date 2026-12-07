import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { type FastifyReply, type FastifyRequest } from 'fastify';
import { ErroDeDominio } from '@/shared/domain';

export interface CorpoDeErro {
  readonly erro: string;
  readonly [detalhe: string]: unknown;
}

interface RespostaDeErro {
  readonly status: number;
  readonly corpo: CorpoDeErro;
}

const METODO_ACEITO = 'GET';
const PRIMEIRO_STATUS_DE_FALHA_INTERNA = 500;

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(excecao: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const requisicao = http.getRequest<FastifyRequest>();
    const resposta = this.traduzir(excecao, requisicao);

    if (resposta.status >= PRIMEIRO_STATUS_DE_FALHA_INTERNA) {
      this.logger.error(
        `Falha em ${requisicao.method} ${requisicao.url}`,
        excecao instanceof Error ? excecao.stack : String(excecao),
      );
    }

    void http.getResponse<FastifyReply>().status(resposta.status).send(resposta.corpo);
  }

  private traduzir(excecao: unknown, requisicao: FastifyRequest): RespostaDeErro {
    if (requisicao.method !== METODO_ACEITO) {
      return metodoNaoPermitido(requisicao.method);
    }

    if (excecao instanceof ErroDeDominio) {
      return { status: excecao.httpStatus, corpo: { erro: excecao.message, ...excecao.detalhes } };
    }

    if (excecao instanceof NotFoundException) {
      return {
        status: HttpStatus.NOT_FOUND,
        corpo: { erro: 'Rota não encontrada', caminho: caminhoSemConsulta(requisicao.url) },
      };
    }

    if (
      excecao instanceof HttpException &&
      excecao.getStatus() < PRIMEIRO_STATUS_DE_FALHA_INTERNA
    ) {
      return { status: excecao.getStatus(), corpo: { erro: excecao.message } };
    }

    return { status: HttpStatus.INTERNAL_SERVER_ERROR, corpo: { erro: 'Erro interno' } };
  }
}

export function responderUrlInvalida(
  _erro: Error,
  requisicao: FastifyRequest,
  resposta: FastifyReply,
): void {
  const { status, corpo } =
    requisicao.method === METODO_ACEITO
      ? {
          status: HttpStatus.BAD_REQUEST,
          corpo: { erro: 'URL inválida', caminho: caminhoSemConsulta(requisicao.url) },
        }
      : metodoNaoPermitido(requisicao.method);

  void resposta.status(status).send(corpo);
}

function metodoNaoPermitido(metodo: string): RespostaDeErro {
  return {
    status: HttpStatus.METHOD_NOT_ALLOWED,
    corpo: { erro: 'Método não permitido', metodo_recebido: metodo },
  };
}

function caminhoSemConsulta(url: string): string {
  const inicioDaConsulta = url.indexOf('?');

  return inicioDaConsulta === -1 ? url : url.slice(0, inicioDaConsulta);
}
