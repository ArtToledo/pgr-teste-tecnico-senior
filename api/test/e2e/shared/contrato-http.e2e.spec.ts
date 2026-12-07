import { Controller, Get, Inject } from '@nestjs/common';
import {
  ErroDeParametroInvalido,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
} from '@/shared/application';
import { ErroDeRecursoInexistente } from '@/shared/domain';
import { PrismaService } from '@/shared/prisma';
import { type AppDeTeste, iniciarApp } from '../support/app';

class ErroDeExemploInexistente extends ErroDeRecursoInexistente {
  constructor() {
    super('Reunião não encontrada');
  }
}

@Controller('teste')
class ControladorDeTeste {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  @Get('parametro-invalido')
  parametroInvalido(): never {
    throw new ErroDeParametroInvalido('nivel inválido', {
      valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'],
    });
  }

  @Get('inexistente')
  inexistente(): never {
    throw new ErroDeExemploInexistente();
  }

  @Get('falha')
  falha(): never {
    throw new Error('senha=segredo na string de conexao');
  }

  @Get('tres-consultas')
  async tresConsultas(): Promise<{ consultas_sql: number }> {
    await this.prisma.planta.count();
    await this.prisma.pessoa.count();
    await this.prisma.reuniao.count();
    return { consultas_sql: this.medidor.medir().consultasSql };
  }
}

describe('contrato HTTP compartilhado', () => {
  let api: AppDeTeste;

  beforeAll(async () => {
    api = await iniciarApp({ controladores: [ControladorDeTeste] });
  });

  afterAll(async () => {
    await api.app.close();
  });

  it('erro de parametro vira 400 no formato do legado, com os detalhes na raiz', async () => {
    const resposta = await api.requisitar('/teste/parametro-invalido');

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({
      erro: 'nivel inválido',
      valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'],
    });
  });

  it('recurso inexistente vira 404 com a mensagem do dominio', async () => {
    const resposta = await api.requisitar('/teste/inexistente');

    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toEqual({ erro: 'Reunião não encontrada' });
  });

  it('erro inesperado vira 500 sem vazar a mensagem interna', async () => {
    const resposta = await api.requisitar('/teste/falha');

    expect(resposta.statusCode).toBe(500);
    expect(resposta.json()).toEqual({ erro: 'Erro interno' });
  });

  it('rota inexistente vira 404 com o caminho, sem a query string', async () => {
    const resposta = await api.requisitar('/api/nao-existe?x=1');

    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toEqual({ erro: 'Rota não encontrada', caminho: '/api/nao-existe' });
  });

  it.each(['/api/%zz', '/api/reunioes/%zz/resumo'])(
    'URL com escape percentual invalido (%s) vira 400 no formato do contrato, sem a query string',
    async (caminho) => {
      const resposta = await api.requisitar(`${caminho}?x=1`);

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({ erro: 'URL inválida', caminho });
    },
  );

  it('URL com escape percentual invalido em metodo diferente de GET vira 405', async () => {
    const resposta = await api.requisitar({ method: 'POST', url: '/api/%zz' });

    expect(resposta.statusCode).toBe(405);
    expect(resposta.json()).toEqual({ erro: 'Método não permitido', metodo_recebido: 'POST' });
  });

  it.each(['POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'] as const)(
    '%s vira 405 com o metodo recebido, em rota existente ou nao',
    async (metodo) => {
      for (const url of ['/health', '/api/nao-existe']) {
        const resposta = await api.requisitar({ method: metodo, url });

        expect(resposta.statusCode).toBe(405);
        if (metodo !== 'HEAD') {
          expect(resposta.json()).toEqual({
            erro: 'Método não permitido',
            metodo_recebido: metodo,
          });
        }
      }
    },
  );

  it('aceita barra no fim do caminho, como o legado', async () => {
    const resposta = await api.requisitar('/health/');

    expect(resposta.statusCode).toBe(200);
  });

  it('a requisicao enxerga o numero real de comandos SQL que ela mesma disparou', async () => {
    const [primeira, segunda] = await Promise.all([
      api.requisitar('/teste/tres-consultas'),
      api.requisitar('/teste/tres-consultas'),
    ]);

    expect(primeira.json()).toEqual({ consultas_sql: 3 });
    expect(segunda.json()).toEqual({ consultas_sql: 3 });
  });
});
