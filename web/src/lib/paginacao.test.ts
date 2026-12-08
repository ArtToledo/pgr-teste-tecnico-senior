import { describe, expect, it } from 'vitest';
import {
  anteriorVoltaAoInicio,
  estadoDaPaginacao,
  faixaDeItens,
  lerPaginacao,
  numeroDaPagina,
  paginaAnterior,
  parametrosDaPaginacao,
  proximaPagina,
  type Paginacao,
} from './paginacao';

const busca = (texto: string) => new URLSearchParams(texto);

describe('lerPaginacao', () => {
  it('sem parametros e a primeira pagina com o limite padrao da API', () => {
    const paginacao = lerPaginacao(busca(''), null);

    expect(paginacao.limite).toBeUndefined();
    expect(paginacao.pagina).toBeUndefined();
    expect(numeroDaPagina(paginacao)).toBe(1);
  });

  it('le numero e cursor da URL e a pilha de cursores do historico', () => {
    expect(lerPaginacao(busca('?pagina=3&cursor=24'), { anteriores: [12], tamanho: 12 })).toEqual({
      limite: undefined,
      pagina: { numero: 3, cursor: 24, anteriores: [12], tamanho: 12 },
    });
  });

  it('link colado sem historico abre a pagina com a pilha vazia', () => {
    expect(lerPaginacao(busca('?pagina=5&cursor=48'), null).pagina).toEqual({
      numero: 5,
      cursor: 48,
      anteriores: [],
      tamanho: undefined,
    });
  });

  it('descarta pilha maior que as paginas antes desta ou com valor que nao e id', () => {
    expect(
      lerPaginacao(busca('?pagina=2&cursor=12'), { anteriores: [5] }).pagina?.anteriores,
    ).toEqual([]);
    expect(
      lerPaginacao(busca('?pagina=4&cursor=36'), { anteriores: [12, 'x'] }).pagina?.anteriores,
    ).toEqual([]);
  });

  it('numero sem cursor, cursor sem numero ou numero 1 voltam a primeira pagina', () => {
    expect(lerPaginacao(busca('?pagina=3'), null).pagina).toBeUndefined();
    expect(lerPaginacao(busca('?cursor=24'), null).pagina).toBeUndefined();
    expect(lerPaginacao(busca('?pagina=1&cursor=24'), null).pagina).toBeUndefined();
    expect(lerPaginacao(busca('?pagina=x&cursor=24'), null).pagina).toBeUndefined();
  });

  it('limite so vale se for uma das opcoes da tela', () => {
    expect(lerPaginacao(busca('?limite=25'), null).limite).toBe(25);
    expect(lerPaginacao(busca('?limite=7'), null).limite).toBeUndefined();
    expect(lerPaginacao(busca('?limite=101'), null).limite).toBeUndefined();
  });
});

describe('avancar e voltar', () => {
  const primeira: Paginacao = {};

  it('a proxima pagina empilha o cursor da pagina que fica para tras', () => {
    const segunda = proximaPagina(primeira, 12, 12);
    const terceira = proximaPagina(segunda, 24, 12);

    expect(segunda.pagina).toEqual({ numero: 2, cursor: 12, anteriores: [], tamanho: 12 });
    expect(terceira.pagina).toEqual({ numero: 3, cursor: 24, anteriores: [12], tamanho: 12 });
  });

  it('anterior desempilha ate a primeira pagina', () => {
    const terceira = proximaPagina(proximaPagina(primeira, 12, 12), 24, 12);
    const segunda = paginaAnterior(terceira);

    expect(segunda.pagina).toEqual({ numero: 2, cursor: 12, anteriores: [], tamanho: 12 });
    expect(paginaAnterior(segunda).pagina).toBeUndefined();
  });

  it('sem a pilha, anterior volta ao inicio em vez de inventar um cursor', () => {
    const colada = lerPaginacao(busca('?pagina=5&cursor=48'), null);

    expect(anteriorVoltaAoInicio(colada)).toBe(true);
    expect(paginaAnterior(colada)).toEqual({ limite: undefined });
  });

  it('depois de um link colado, a pagina visitada entra na pilha e anterior volta a ela', () => {
    const colada = lerPaginacao(busca('?pagina=5&cursor=48'), null);
    const sexta = proximaPagina(colada, 60, 12);

    expect(anteriorVoltaAoInicio(sexta)).toBe(false);
    expect(paginaAnterior(sexta).pagina).toMatchObject({ numero: 5, cursor: 48 });
  });

  it('na segunda pagina anterior nunca precisa da pilha', () => {
    const segunda = lerPaginacao(busca('?pagina=2&cursor=12'), null);

    expect(anteriorVoltaAoInicio(segunda)).toBe(false);
    expect(paginaAnterior(segunda).pagina).toBeUndefined();
  });

  it('avancar e voltar preservam o limite escolhido', () => {
    const segunda = proximaPagina({ limite: 25 }, 25, 25);

    expect(segunda.limite).toBe(25);
    expect(paginaAnterior(segunda)).toEqual({ limite: 25 });
  });
});

describe('URL e historico', () => {
  it('a URL leva limite, numero e cursor; a pilha vai para o estado do historico', () => {
    const terceira: Paginacao = {
      limite: 25,
      pagina: { numero: 3, cursor: 50, anteriores: [25], tamanho: 25 },
    };

    expect(parametrosDaPaginacao(terceira)).toEqual({ limite: 25, pagina: 3, cursor: 50 });
    expect(estadoDaPaginacao(terceira)).toEqual({ anteriores: [25], tamanho: 25 });
    expect(
      lerPaginacao(busca('?limite=25&pagina=3&cursor=50'), estadoDaPaginacao(terceira)),
    ).toEqual(terceira);
  });

  it('a primeira pagina nao poe nada na URL nem no historico', () => {
    expect(parametrosDaPaginacao({})).toEqual({
      limite: undefined,
      pagina: undefined,
      cursor: undefined,
    });
    expect(estadoDaPaginacao({})).toBeNull();
  });
});

describe('faixaDeItens', () => {
  it('na primeira pagina vai de 1 ao tamanho da pagina', () => {
    expect(faixaDeItens({}, 12, true)).toEqual({ inicio: 1, fim: 12 });
    expect(faixaDeItens({}, 5, false)).toEqual({ inicio: 1, fim: 5 });
  });

  it('pagina cheia com proxima diz o proprio tamanho', () => {
    const terceira = lerPaginacao(busca('?pagina=3&cursor=24'), { anteriores: [12], tamanho: 12 });

    expect(faixaDeItens(terceira, 12, true)).toEqual({ inicio: 25, fim: 36 });
  });

  it('link colado nao tem faixa, mesmo com limite e pagina cheia', () => {
    expect(faixaDeItens(lerPaginacao(busca('?limite=10&pagina=2&cursor=12'), null), 10, true)).toBe(
      undefined,
    );
    expect(faixaDeItens(lerPaginacao(busca('?pagina=999&cursor=5'), null), 3, true)).toBe(
      undefined,
    );
  });

  it('pilha que nao cobre as paginas antes desta nao tem faixa', () => {
    const depoisDeColado = proximaPagina(lerPaginacao(busca('?pagina=5&cursor=48'), null), 60, 12);

    expect(faixaDeItens(depoisDeColado, 12, true)).toBeUndefined();
  });

  it('ultima pagina curta usa o tamanho guardado ao avancar ou o limite escolhido', () => {
    const segunda = proximaPagina({}, 12, 12);

    expect(faixaDeItens(segunda, 3, false)).toEqual({ inicio: 13, fim: 15 });
    expect(faixaDeItens(proximaPagina({ limite: 10 }, 10, 10), 4, false)).toEqual({
      inicio: 11,
      fim: 14,
    });
  });

  it('ultima pagina curta de um link colado nao inventa a faixa', () => {
    const colada = lerPaginacao(busca('?pagina=4&cursor=36'), null);

    expect(faixaDeItens(colada, 3, false)).toBeUndefined();
  });

  it('pagina sem itens nao tem faixa', () => {
    expect(faixaDeItens({}, 0, false)).toBeUndefined();
  });
});
