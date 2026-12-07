import { MassaDeTeste } from '@test/builders';
import { limparBanco } from '../../integration/support/banco';
import { type AppDeTeste, iniciarApp } from '../support/app';

interface PaginaDeEscalonamentos {
  total: number;
  consultas_sql: number;
  itens: { id: number; profundidade_cadeia: number; tipo_movimento: string }[];
  proximo_cursor: number | null;
}

describe('GET /api/escalonamentos', () => {
  let api: AppDeTeste;
  let ids: number[];

  beforeAll(async () => {
    api = await iniciarApp();
    await limparBanco(api.prisma);
    const massa = new MassaDeTeste(api.prisma);
    const planta = await massa.planta();
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    const piap = await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id });
    ids = [];
    let anterior: bigint | null = null;
    for (let i = 0; i < 4; i += 1) {
      const escalonamento = await massa.escalonamento({
        piapId: piap.id,
        nivelOrigem: `N${i + 1}`,
        nivelDestino: `N${i + 2}`,
        campoEscalonadoId: anterior,
      });
      anterior = escalonamento.id;
      ids.push(Number(escalonamento.id));
    }
  });

  afterAll(async () => {
    await api.app.close();
  });

  it('responde 200 com a trilha no formato do legado, os campos aditivos e 3 comandos SQL: pagina, PIAPs e cadeia de anteriores', async () => {
    const resposta = await api.requisitar('/api/escalonamentos');
    const corpo = resposta.json<PaginaDeEscalonamentos>();

    expect(resposta.statusCode).toBe(200);
    expect(Object.keys(corpo)).toEqual([
      'total',
      'tempo_ms',
      'consultas_sql',
      'itens',
      'proximo_cursor',
    ]);
    expect(corpo.total).toBe(4);
    expect(corpo.consultas_sql).toBe(3);
    expect(corpo.itens.map((item) => item.profundidade_cadeia)).toEqual([1, 2, 3, 4]);
    expect(corpo.itens.every((item) => item.tipo_movimento === 'ESCALONAMENTO_DIRETO')).toBe(true);
  });

  it('aceita a barra final como o legado', async () => {
    expect((await api.requisitar('/api/escalonamentos/')).statusCode).toBe(200);
  });

  it('filtra por origem e destino normalizados', async () => {
    const corpo = (
      await api.requisitar('/api/escalonamentos?nivelOrigem=n2&nivelDestino=%20n3%20')
    ).json<PaginaDeEscalonamentos>();

    expect(corpo.itens.map((item) => item.id)).toEqual([ids[1]]);
  });

  it.each([
    ['nivelOrigem=N9', 'nivelOrigem inválido'],
    ['nivelDestino=X', 'nivelDestino inválido'],
  ])('%s responde 400 so com o erro do legado', async (consulta, erro) => {
    const resposta = await api.requisitar(`/api/escalonamentos?${consulta}`);

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro });
  });

  it('cursor invalido responde 400', async () => {
    const resposta = await api.requisitar('/api/escalonamentos?cursor=-1');

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: 'cursor inválido', valor_recebido: '-1' });
  });

  it('pagina pelo cursor ate o fim sem repetir nem pular', async () => {
    const vistos: number[] = [];
    let cursor: number | null = null;
    let paginas = 0;

    do {
      const consulta: string = cursor === null ? '' : `&cursor=${cursor}`;
      const corpo: PaginaDeEscalonamentos = (
        await api.requisitar(`/api/escalonamentos?limite=3${consulta}`)
      ).json<PaginaDeEscalonamentos>();
      vistos.push(...corpo.itens.map((item) => item.id));
      cursor = corpo.proximo_cursor;
      paginas += 1;
    } while (cursor !== null);

    expect(vistos).toEqual(ids);
    expect(paginas).toBe(2);
  });

  it('metodo diferente de GET responde 405', async () => {
    const resposta = await api.requisitar({ method: 'DELETE', url: '/api/escalonamentos' });

    expect(resposta.statusCode).toBe(405);
  });
});
