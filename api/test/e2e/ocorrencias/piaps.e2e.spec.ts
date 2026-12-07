import { MassaDeTeste } from '@test/builders';
import { limparBanco } from '../../integration/support/banco';
import { type AppDeTeste, iniciarApp } from '../support/app';

interface PaginaDePiaps {
  total: number;
  consultas_sql: number;
  itens: { id: number; status: string; top3: boolean }[];
  proximo_cursor: number | null;
}

describe('GET /api/piaps', () => {
  let api: AppDeTeste;
  let ids: number[];

  beforeAll(async () => {
    api = await iniciarApp();
    await limparBanco(api.prisma);
    const massa = new MassaDeTeste(api.prisma);
    const planta = await massa.planta();
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    ids = [];
    for (let i = 0; i < 5; i += 1) {
      const piap = await massa.piap({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        top3: i < 2,
        status: i === 0 ? 'fechado' : 'ABERTO',
      });
      await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: piap.id });
      ids.push(Number(piap.id));
    }
  });

  afterAll(async () => {
    await api.app.close();
  });

  it('responde 200 com a lista no formato do legado e 3 comandos SQL: PIAPs, escalonamentos e comentarios', async () => {
    const resposta = await api.requisitar('/api/piaps');
    const corpo = resposta.json<PaginaDePiaps>();

    expect(resposta.statusCode).toBe(200);
    expect(Object.keys(corpo)).toEqual([
      'total',
      'tempo_ms',
      'consultas_sql',
      'itens',
      'proximo_cursor',
    ]);
    expect(corpo.total).toBe(5);
    expect(corpo.consultas_sql).toBe(3);
    expect(corpo.itens.map((piap) => piap.id)).toEqual(ids);
    expect(corpo.proximo_cursor).toBeNull();
  });

  it('aceita a barra final como o legado', async () => {
    expect((await api.requisitar('/api/piaps/')).statusCode).toBe(200);
  });

  it('combina status e top3 na query', async () => {
    const corpo = (
      await api.requisitar('/api/piaps?status=Fechado&top3=sim')
    ).json<PaginaDePiaps>();

    expect(corpo.itens.map((piap) => piap.id)).toEqual([ids[0]]);
  });

  it('top3 com valor desconhecido e ignorado', async () => {
    const resposta = await api.requisitar('/api/piaps?top3=talvez');

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json<PaginaDePiaps>().total).toBe(5);
  });

  it('status invalido responde 400 so com o erro do legado', async () => {
    const resposta = await api.requisitar('/api/piaps?status=em-andamento');

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: 'Filtro de status inválido' });
  });

  it('limite invalido responde 400 com a faixa aceita', async () => {
    const resposta = await api.requisitar('/api/piaps?limite=0');

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({
      erro: 'limite inválido',
      valor_recebido: '0',
      minimo: 1,
      maximo: 100,
    });
  });

  it('pagina pelo cursor ate o fim sem repetir nem pular', async () => {
    const vistos: number[] = [];
    let cursor: number | null = null;
    let paginas = 0;

    do {
      const consulta: string = cursor === null ? '' : `&cursor=${cursor}`;
      const corpo: PaginaDePiaps = (
        await api.requisitar(`/api/piaps?limite=2${consulta}`)
      ).json<PaginaDePiaps>();
      vistos.push(...corpo.itens.map((piap) => piap.id));
      cursor = corpo.proximo_cursor;
      paginas += 1;
    } while (cursor !== null);

    expect(vistos).toEqual(ids);
    expect(paginas).toBe(3);
  });

  it('metodo diferente de GET responde 405', async () => {
    const resposta = await api.requisitar({ method: 'POST', url: '/api/piaps' });

    expect(resposta.statusCode).toBe(405);
  });
});
