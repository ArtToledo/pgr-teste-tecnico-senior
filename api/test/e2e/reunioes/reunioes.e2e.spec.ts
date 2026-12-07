import { instante, MassaDeTeste } from '@test/builders';
import { limparBanco } from '../../integration/support/banco';
import { type AppDeTeste, iniciarApp } from '../support/app';

interface PaginaDeReunioes {
  total: number;
  consultas_sql: number;
  itens: { id: number }[];
  proximo_cursor: number | null;
}

describe('rotas de reunioes', () => {
  let api: AppDeTeste;
  let massa: MassaDeTeste;

  beforeAll(async () => {
    api = await iniciarApp();
  });

  beforeEach(async () => {
    await limparBanco(api.prisma);
    massa = new MassaDeTeste(api.prisma);
  });

  afterAll(async () => {
    await api.app.close();
  });

  describe('GET /api/reunioes', () => {
    it('responde 200 com o envelope do legado e o cursor aditivo', async () => {
      const planta = await massa.planta({ nome: 'Planta Alfa', codigo: 'ALF' });
      const reuniao = await massa.reuniao({ plantaId: planta.id });

      const resposta = await api.requisitar('/api/reunioes');

      expect(resposta.statusCode).toBe(200);
      expect(resposta.json()).toEqual({
        total: 1,
        tempo_ms: expect.any(Number) as unknown,
        consultas_sql: 4,
        itens: [
          expect.objectContaining({
            id: Number(reuniao.id),
            planta_nome: 'Planta Alfa (ALF)',
            nivel_alerta: 'NORMAL',
          }) as unknown,
        ],
        proximo_cursor: null,
      });
    });

    it('pagina pelo cursor ate o fim, sem repetir nem pular reuniao', async () => {
      const planta = await massa.planta();
      const criadas: number[] = [];
      for (let i = 0; i < 5; i += 1) {
        criadas.push(Number((await massa.reuniao({ plantaId: planta.id })).id));
      }

      const vistas: number[] = [];
      let cursor: number | null = null;
      do {
        const url: string =
          cursor === null ? '/api/reunioes?limite=2' : `/api/reunioes?limite=2&cursor=${cursor}`;
        const pagina = (await api.requisitar(url)).json<PaginaDeReunioes>();
        vistas.push(...pagina.itens.map((item) => item.id));
        cursor = pagina.proximo_cursor;
      } while (cursor !== null);

      expect(vistas).toEqual(criadas);
    });

    it('aplica os filtros de planta, nivel e turno vindos da query string', async () => {
      const alfa = await massa.planta();
      const beta = await massa.planta();
      const alvo = await massa.reuniao({
        plantaId: alfa.id,
        nivel: 'N3',
        inicio: instante('2026-03-10 23:10:00'),
      });
      await massa.reuniao({ plantaId: alfa.id, nivel: 'N3' });
      await massa.reuniao({
        plantaId: beta.id,
        nivel: 'N3',
        inicio: instante('2026-03-10 23:10:00'),
      });

      const resposta = await api.requisitar(`/api/reunioes?plantaId=${alfa.id}&nivel=n3&turno=C`);

      expect(resposta.json<PaginaDeReunioes>().itens.map((item) => item.id)).toEqual([
        Number(alvo.id),
      ]);
    });

    it('plantaId invalido vira 400 com o valor recebido', async () => {
      const resposta = await api.requisitar('/api/reunioes?plantaId=abc');

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({ erro: 'plantaId inválido', valor_recebido: 'abc' });
    });

    it('plantaId repetido na query e lido unido por virgula e recusado, como no legado', async () => {
      const resposta = await api.requisitar('/api/reunioes?plantaId=1&plantaId=2');

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({ erro: 'plantaId inválido', valor_recebido: '1,2' });
    });

    it('nivel invalido vira 400 com os valores aceitos', async () => {
      const resposta = await api.requisitar('/api/reunioes?nivel=N9');

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({
        erro: 'nivel inválido',
        valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'],
      });
    });

    it('limite fora da faixa vira 400', async () => {
      const resposta = await api.requisitar('/api/reunioes?limite=0');

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({
        erro: 'limite inválido',
        valor_recebido: '0',
        minimo: 1,
        maximo: 100,
      });
    });

    it('metodo diferente de GET vira 405', async () => {
      const resposta = await api.requisitar({ method: 'POST', url: '/api/reunioes' });

      expect(resposta.statusCode).toBe(405);
      expect(resposta.json()).toEqual({ erro: 'Método não permitido', metodo_recebido: 'POST' });
    });
  });

  describe('GET /api/reunioes/:id/resumo', () => {
    it('responde 200 com o resumo e o numero real de comandos SQL, 7 para reuniao sem PIAP', async () => {
      const planta = await massa.planta({ nome: 'Planta Alfa', codigo: 'ALF' });
      const reuniao = await massa.reuniao({ plantaId: planta.id });

      const resposta = await api.requisitar(`/api/reunioes/${reuniao.id}/resumo`);

      expect(resposta.statusCode).toBe(200);
      expect(resposta.json()).toMatchObject({
        consultas_sql: 7,
        reuniao: { id: Number(reuniao.id), planta: { nome: 'Planta Alfa', codigo: 'ALF' } },
        participantes: [],
        presentes: 0,
        ausentes: 0,
        pilar_mais_demorado: '',
      });
    });

    it('aceita barra no fim do caminho, como o legado', async () => {
      const planta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });

      const resposta = await api.requisitar(`/api/reunioes/${reuniao.id}/resumo/`);

      expect(resposta.statusCode).toBe(200);
    });

    it('id que nao e numero vira 400 so com a mensagem do legado', async () => {
      const resposta = await api.requisitar('/api/reunioes/abc/resumo');

      expect(resposta.statusCode).toBe(400);
      expect(resposta.json()).toEqual({ erro: 'ID de reunião inválido' });
    });

    it('reuniao inexistente vira 404 "Reunião não encontrada"', async () => {
      const resposta = await api.requisitar('/api/reunioes/999/resumo');

      expect(resposta.statusCode).toBe(404);
      expect(resposta.json()).toEqual({ erro: 'Reunião não encontrada' });
    });
  });
});
