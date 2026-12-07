import { setTimeout as esperar } from 'node:timers/promises';
import { ContextoDaRequisicao } from '@/shared/http';

describe('ContextoDaRequisicao', () => {
  it('fora de uma requisicao, mede zero e ignora comandos', () => {
    const contexto = new ContextoDaRequisicao();

    contexto.registrarComandoSql();

    expect(contexto.medir()).toEqual({ tempoMs: 0, consultasSql: 0 });
  });

  it('conta os comandos registrados dentro da requisicao, atravessando await', async () => {
    const contexto = new ContextoDaRequisicao();

    const consultas = await contexto.executar(async () => {
      contexto.registrarComandoSql();
      await esperar(1);
      contexto.registrarComandoSql();
      return contexto.medir().consultasSql;
    });

    expect(consultas).toBe(2);
  });

  it('nao mistura contagens de requisicoes concorrentes', async () => {
    const contexto = new ContextoDaRequisicao();
    const requisicao = (comandos: number) =>
      contexto.executar(async () => {
        for (let i = 0; i < comandos; i += 1) {
          contexto.registrarComandoSql();
          await esperar(1);
        }
        return contexto.medir().consultasSql;
      });

    await expect(Promise.all([requisicao(3), requisicao(5), requisicao(1)])).resolves.toEqual([
      3, 5, 1,
    ]);
  });

  it('mede o tempo decorrido em milissegundos inteiros', async () => {
    const contexto = new ContextoDaRequisicao();

    const tempoMs = await contexto.executar(async () => {
      await esperar(20);
      return contexto.medir().tempoMs;
    });

    expect(Number.isInteger(tempoMs)).toBe(true);
    expect(tempoMs).toBeGreaterThanOrEqual(15);
  });

  it('deixa a contagem da requisicao legivel pelo dono depois que ela termina', async () => {
    const contexto = new ContextoDaRequisicao();
    const requisicao = {};

    await contexto.executar(async () => {
      contexto.registrarComandoSql();
      await esperar(1);
      contexto.registrarComandoSql();
    }, requisicao);

    expect(contexto.comandosSqlDe(requisicao)).toBe(2);
  });

  it('nao tem contagem para quem nao passou pelo contexto', () => {
    const contexto = new ContextoDaRequisicao();

    expect(contexto.comandosSqlDe({})).toBeUndefined();
  });
});
