import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '@/shared/prisma';
import { type AppDeTeste, iniciarApp } from '../support/app';

@Controller('teste-metricas')
class ControladorDeTeste {
  constructor(private readonly prisma: PrismaService) {}

  @Get('tres-consultas')
  async tresConsultas(): Promise<{ ok: true }> {
    await this.prisma.planta.count();
    await this.prisma.pessoa.count();
    await this.prisma.reuniao.count();
    return { ok: true };
  }
}

describe('GET /metrics', () => {
  let api: AppDeTeste;

  beforeEach(async () => {
    api = await iniciarApp({ controladores: [ControladorDeTeste] });
  });

  afterEach(async () => {
    await api.app.close();
  });

  async function metricas(): Promise<string> {
    const resposta = await api.requisitar('/metrics');

    expect(resposta.statusCode).toBe(200);
    expect(resposta.headers['content-type']).toContain('text/plain');

    return resposta.body;
  }

  it('expoe a duracao das requisicoes por metodo, rota e status', async () => {
    await api.requisitar('/teste-metricas/tres-consultas');
    await api.requisitar('/teste-metricas/tres-consultas');

    expect(await metricas()).toContain(
      'http_request_duration_seconds_count{method="GET",route="/teste-metricas/tres-consultas",status="200"} 2',
    );
  });

  it('registra quantos comandos SQL cada requisicao emitiu, por rota e status', async () => {
    await api.requisitar('/teste-metricas/tres-consultas');
    await api.requisitar('/teste-metricas/tres-consultas');

    const corpo = await metricas();

    expect(corpo).toContain(
      'http_request_sql_commands_sum{route="/teste-metricas/tres-consultas",status="200"} 6',
    );
    expect(corpo).toContain(
      'http_request_sql_commands_count{route="/teste-metricas/tres-consultas",status="200"} 2',
    );
  });

  it.each([7, 8])(
    'o histograma de comandos SQL tem faixa propria para %i, os dois tamanhos do resumo',
    async (comandos) => {
      await api.requisitar('/teste-metricas/tres-consultas');

      expect(await metricas()).toContain(
        `http_request_sql_commands_bucket{le="${comandos}",route="/teste-metricas/tres-consultas",status="200"} 1`,
      );
    },
  );

  it('usa o padrao da rota como rotulo, nao o caminho com o id', async () => {
    await api.requisitar('/api/reunioes/abc/resumo');

    const corpo = await metricas();

    expect(corpo).toContain('route="/api/reunioes/:id/resumo",status="400"');
    expect(corpo).not.toContain('/api/reunioes/abc/resumo');
  });

  it('agrupa caminhos inexistentes num rotulo so, sem contar comandos SQL', async () => {
    await api.requisitar('/nao/existe/1');
    await api.requisitar('/nao/existe/2');

    const corpo = await metricas();

    expect(corpo).toContain(
      'http_request_duration_seconds_count{method="GET",route="nao_encontrada",status="404"} 2',
    );
    expect(corpo).not.toContain('http_request_sql_commands_count{route="nao_encontrada"');
  });
});
