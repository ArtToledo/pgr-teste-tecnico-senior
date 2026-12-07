import {
  ErroDeParametroInvalido,
  LIMITE_MAXIMO,
  lerPaginacao,
  linhasABuscar,
  montarPagina,
  respostaPaginada,
} from '@/shared/application';

const LIMITE_PADRAO = 12;
const comId = (...ids: number[]) => ids.map((id) => ({ id }));

describe('lerPaginacao', () => {
  it('usa o limite padrao da rota e nenhum cursor quando nada e informado', () => {
    expect(lerPaginacao({}, LIMITE_PADRAO)).toEqual({ limite: LIMITE_PADRAO, cursor: null });
  });

  it('aceita exatamente os limites 1 e 100', () => {
    expect(lerPaginacao({ limite: '1' }, LIMITE_PADRAO).limite).toBe(1);
    expect(lerPaginacao({ limite: String(LIMITE_MAXIMO) }, LIMITE_PADRAO).limite).toBe(100);
  });

  it.each(['0', '101', 'dez', '-5', '2.5'])('recusa limite %p com 400', (limite) => {
    expect(() => lerPaginacao({ limite }, LIMITE_PADRAO)).toThrow(
      expect.objectContaining({
        httpStatus: 400,
        message: 'limite inválido',
        detalhes: { valor_recebido: limite, minimo: 1, maximo: 100 },
      }) as Error,
    );
  });

  it('le o cursor como o ultimo id visto', () => {
    expect(lerPaginacao({ cursor: '120' }, LIMITE_PADRAO).cursor).toBe(120);
  });

  it.each(['abc', '-1'])('recusa cursor %p com 400', (cursor) => {
    expect(() => lerPaginacao({ cursor }, LIMITE_PADRAO)).toThrow(ErroDeParametroInvalido);
  });
});

describe('montarPagina', () => {
  const paginacao = { limite: 2, cursor: null };

  it('busca uma linha a mais que o limite para saber se ha proxima pagina', () => {
    expect(linhasABuscar(paginacao)).toBe(3);
  });

  it('com uma linha alem do limite, corta e aponta o cursor para o ultimo item entregue', () => {
    expect(montarPagina(comId(4, 7, 9), paginacao, (linha) => linha.id)).toEqual({
      itens: comId(4, 7),
      proximoCursor: 7,
    });
  });

  it('com exatamente o limite, e a ultima pagina', () => {
    expect(montarPagina(comId(4, 7), paginacao, (linha) => linha.id).proximoCursor).toBeNull();
  });

  it('sem linhas, devolve pagina vazia e cursor nulo', () => {
    expect(montarPagina([], paginacao, (linha: { id: number }) => linha.id)).toEqual({
      itens: [],
      proximoCursor: null,
    });
  });
});

describe('respostaPaginada', () => {
  it('mantem a ordem de campos do legado e acrescenta proximo_cursor no fim', () => {
    const resposta = respostaPaginada(
      { itens: comId(1, 2), proximoCursor: 2 },
      { tempoMs: 5, consultasSql: 3 },
    );

    expect(Object.keys(resposta)).toEqual([
      'total',
      'tempo_ms',
      'consultas_sql',
      'itens',
      'proximo_cursor',
    ]);
    expect(resposta).toEqual({
      total: 2,
      tempo_ms: 5,
      consultas_sql: 3,
      itens: comId(1, 2),
      proximo_cursor: 2,
    });
  });
});
