import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ErroApi, mensagemDoCorpo } from './cliente';

function responder(status: number, corpo: string) {
  const buscar = vi.fn<typeof fetch>().mockResolvedValue(new Response(corpo, { status }));
  vi.stubGlobal('fetch', buscar);

  return buscar;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mensagemDoCorpo', () => {
  it('usa o campo erro do formato do legado', () => {
    expect(mensagemDoCorpo(400, { erro: 'nivel inválido', valores_aceitos: ['N1'] })).toBe(
      'nivel inválido',
    );
  });

  it('cai numa mensagem com o status quando o corpo nao tem erro', () => {
    expect(mensagemDoCorpo(502, null)).toBe('A API respondeu 502 sem mensagem de erro.');
    expect(mensagemDoCorpo(500, { erro: '' })).toBe('A API respondeu 500 sem mensagem de erro.');
  });
});

describe('api', () => {
  it('monta a query string dos filtros e do cursor', async () => {
    const buscar = responder(
      200,
      JSON.stringify({ total: 0, tempo_ms: 1, consultas_sql: 1, itens: [] }),
    );

    await api.listarReunioes(
      { plantaId: 3, nivel: 'N2', turno: undefined },
      { limite: 25, cursor: 40 },
    );

    expect(buscar.mock.calls[0]?.[0]).toBe('/api/reunioes?plantaId=3&nivel=N2&limite=25&cursor=40');
  });

  it('chama o dashboard com a janela em dias', async () => {
    const buscar = responder(200, '{"planta":{},"snapshots":[]}');

    await api.dashboard(7, 5);

    expect(buscar.mock.calls[0]?.[0]).toBe('/api/dashboard/7?dias=5');
  });

  it('transforma o 404 do legado em ErroApi com a mensagem dele', async () => {
    responder(404, '{"erro":"Reunião não encontrada"}');

    const falha = api.resumoDaReuniao(999999);

    await expect(falha).rejects.toBeInstanceOf(ErroApi);
    await expect(falha).rejects.toMatchObject({ status: 404, message: 'Reunião não encontrada' });
  });

  it('nao quebra quando o proxy devolve HTML em vez de JSON', async () => {
    responder(502, '<html>Bad Gateway</html>');

    await expect(api.listarPiaps({}, {})).rejects.toMatchObject({
      status: 502,
      message: 'A API respondeu 502 sem mensagem de erro.',
    });
  });

  it('traduz falha de rede numa mensagem para o usuario', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(api.listarEscalonamentos({}, {})).rejects.toMatchObject({
      status: 0,
      message: 'Não foi possível falar com a API. Ela está no ar?',
    });
  });

  it('classifica 4xx como erro do cliente, que nao vale repetir', () => {
    expect(new ErroApi(400, 'x').doCliente).toBe(true);
    expect(new ErroApi(500, 'x').doCliente).toBe(false);
    expect(new ErroApi(0, 'x').doCliente).toBe(false);
  });
});
