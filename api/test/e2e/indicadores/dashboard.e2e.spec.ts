import { type Planta } from '@/generated/prisma/client';
import { dia, MassaDeTeste } from '@test/builders';
import { limparBanco } from '../../integration/support/banco';
import { type AppDeTeste, iniciarApp } from '../support/app';

describe('GET /api/dashboard/:plantaId', () => {
  let api: AppDeTeste;
  let planta: Planta;

  beforeAll(async () => {
    api = await iniciarApp();
    await limparBanco(api.prisma);
    const massa = new MassaDeTeste(api.prisma);
    await massa.indicadoresDoLegado();
    planta = await massa.planta({ nome: 'Planta Campinas', codigo: 'CPS' });
    await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-10'), oee: 86 });
    await massa.snapshot({ plantaId: planta.id, periodo: dia('2026-03-09'), oee: 84 });
    await massa.medicao({
      plantaId: planta.id,
      indicadorId: 4,
      periodo: dia('2026-03-10'),
      real: 86,
      overrideValor: '80,5',
    });
  });

  afterAll(async () => {
    await api.app.close();
  });

  it('200 com o contrato do legado e a saude operacional na raiz', async () => {
    const resposta = await api.requisitar(`/api/dashboard/${planta.id}`);

    expect(resposta.statusCode).toBe(200);
    const corpo = resposta.json<Record<string, unknown>>();
    expect(Object.keys(corpo)).toEqual([
      'planta',
      'tempo_ms',
      'consultas_sql',
      'snapshots',
      'saude_operacional',
    ]);
    expect(corpo).toMatchObject({
      planta: { id: planta.id, nome: 'Planta Campinas', codigo: 'CPS' },
      consultas_sql: 5,
      snapshots: [
        {
          id: 1,
          periodo: '2026-03-10',
          oee: 86,
          kpis: [
            {
              medicao_id: 1,
              nome: 'OEE',
              override_valor: 80.5,
              valor_efetivo: 80.5,
              semaforo: 'AMARELO',
            },
          ],
        },
        { id: 2, periodo: '2026-03-09', kpis: [] },
      ],
      saude_operacional: 'ESTAVEL_N1',
    });
    expect(typeof corpo.tempo_ms).toBe('number');
  });

  it('dias limita a janela e valor invalido e ignorado em silencio', async () => {
    const umDia = await api.requisitar(`/api/dashboard/${planta.id}?dias=1`);
    const lixo = await api.requisitar(`/api/dashboard/${planta.id}?dias=abc`);

    expect(umDia.json<{ snapshots: unknown[] }>().snapshots).toHaveLength(1);
    expect(lixo.statusCode).toBe(200);
    expect(lixo.json<{ snapshots: unknown[] }>().snapshots).toHaveLength(2);
  });

  it('aceita barra no fim do caminho, como o legado', async () => {
    const resposta = await api.requisitar(`/api/dashboard/${planta.id}/`);

    expect(resposta.statusCode).toBe(200);
  });

  it('400 com ID de planta invalido, no formato de erro do legado', async () => {
    const resposta = await api.requisitar('/api/dashboard/abc');

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: 'ID de planta inválido' });
  });

  it('404 quando a planta nao existe, no formato de erro do legado', async () => {
    const resposta = await api.requisitar('/api/dashboard/999');

    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toEqual({ erro: 'Planta não encontrada' });
  });

  it('405 para outro metodo na rota', async () => {
    const resposta = await api.requisitar({ method: 'POST', url: `/api/dashboard/${planta.id}` });

    expect(resposta.statusCode).toBe(405);
    expect(resposta.json()).toEqual({ erro: 'Método não permitido', metodo_recebido: 'POST' });
  });
});
