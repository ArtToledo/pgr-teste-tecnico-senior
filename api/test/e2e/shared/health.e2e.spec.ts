import { iniciarApp } from '../support/app';

describe('GET /health', () => {
  it('responde 200 no contrato do legado quando o banco responde', async () => {
    const api = await iniciarApp();

    try {
      const resposta = await api.requisitar('/health');

      expect(resposta.statusCode).toBe(200);
      expect(resposta.json()).toEqual({ status: 'ok', servico: 'cr-digital', banco: 'postgres' });
    } finally {
      await api.app.close();
    }
  });

  it('responde 500 sem detalhe interno quando o banco esta fora', async () => {
    const api = await iniciarApp({
      configuracao: { urlDoBanco: 'postgresql://ninguem:nada@127.0.0.1:1/inexistente' },
    });

    try {
      const resposta = await api.requisitar('/health');

      expect(resposta.statusCode).toBe(500);
      expect(resposta.json()).toEqual({ status: 'erro', servico: 'cr-digital', banco: 'offline' });
    } finally {
      await api.app.close();
    }
  });
});
