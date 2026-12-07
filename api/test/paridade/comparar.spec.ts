import { compararComLegado } from './comparar';

describe('compararComLegado', () => {
  it('ignora tempo_ms e consultas_sql em qualquer nivel', () => {
    expect(
      compararComLegado(
        { tempo_ms: 300, consultas_sql: 61, itens: [{ id: 1 }] },
        { tempo_ms: 4, consultas_sql: 4, itens: [{ id: 1 }] },
      ),
    ).toEqual([]);
  });

  it('aceita campo aditivo depois dos campos do legado', () => {
    expect(
      compararComLegado({ id: 1, nome: 'a' }, { id: 1, nome: 'a', prioridade: 'ALTA' }),
    ).toEqual([]);
  });

  it('acusa campo aditivo antes de um campo do legado e campo fora de ordem', () => {
    expect(
      compararComLegado({ id: 1, nome: 'a' }, { prioridade: 'ALTA', id: 1, nome: 'a' }),
    ).toHaveLength(1);
    expect(compararComLegado({ id: 1, nome: 'a' }, { nome: 'a', id: 1 })).toHaveLength(1);
  });

  it('acusa mesmo valor com tipo diferente e campo ausente', () => {
    expect(compararComLegado({ id: 1 }, { id: '1' })).toEqual([
      expect.objectContaining({ caminho: '$.id', motivo: 'valor diferente' }),
    ]);
    expect(compararComLegado({ id: 1, nota: null }, { id: 1 })).toEqual([
      expect.objectContaining({ caminho: '$.nota', motivo: 'campo ausente' }),
    ]);
  });

  it('compara pela identidade so as listas que o legado devolve sem ORDER BY', () => {
    const legado = { comentarios: [{ id: 9 }, { id: 2 }], itens: [{ id: 9 }, { id: 2 }] };
    const novo = { comentarios: [{ id: 2 }, { id: 9 }], itens: [{ id: 2 }, { id: 9 }] };

    const divergencias = compararComLegado(legado, novo, { listasSemOrdem: ['$.comentarios'] });

    expect(divergencias.map((divergencia) => divergencia.caminho)).toEqual([
      '$.itens[0].id',
      '$.itens[1].id',
    ]);
  });
});
