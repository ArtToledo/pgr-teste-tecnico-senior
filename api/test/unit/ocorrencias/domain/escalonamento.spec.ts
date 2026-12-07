import {
  classificarMovimento,
  PROFUNDIDADE_MAXIMA_DA_CADEIA,
  profundidadeDaCadeia,
} from '@/modules/ocorrencias/domain';

describe('classificarMovimento', () => {
  it.each([
    ['N1', 'N2', 'ESCALONAMENTO_DIRETO'],
    ['N4', 'N5', 'ESCALONAMENTO_DIRETO'],
    ['N1', 'N3', 'ESCALONAMENTO_ACELERADO'],
    ['N1', 'N4', 'ESCALONAMENTO_EMERGENCIAL'],
    ['N1', 'N5', 'ESCALONAMENTO_EMERGENCIAL'],
    ['N3', 'N3', 'REABERTURA_MESMO_NIVEL'],
    ['N3', 'N2', 'DEVOLUCAO_NIVEL_INFERIOR'],
    ['n1', ' N2 ', 'ESCALONAMENTO_DIRETO'],
  ])('%p para %p e %s', (origem, destino, tipo) => {
    expect(classificarMovimento(origem, destino)).toBe(tipo);
  });

  it.each([
    [null, 'N2'],
    ['N1', null],
    ['', 'N2'],
    ['N1', 'N6'],
    ['X', 'Y'],
  ])('%p para %p e INDEFINIDO', (origem, destino) => {
    expect(classificarMovimento(origem, destino)).toBe('INDEFINIDO');
  });
});

describe('profundidadeDaCadeia', () => {
  const cadeia = new Map<number, number | null>([
    [1, null],
    [2, 1],
    [3, 2],
    [4, 3],
    [5, 4],
    [6, 5],
  ]);

  it('escalonamento sem anterior tem profundidade 1', () => {
    expect(profundidadeDaCadeia(null, cadeia)).toBe(1);
  });

  it('anterior que aponta para zero conta como sem anterior', () => {
    expect(profundidadeDaCadeia(0, cadeia)).toBe(1);
  });

  it('anterior inexistente no banco conta como sem anterior', () => {
    expect(profundidadeDaCadeia(99, cadeia)).toBe(1);
  });

  it('cada anterior encontrado soma um nivel', () => {
    expect(profundidadeDaCadeia(1, cadeia)).toBe(2);
    expect(profundidadeDaCadeia(2, cadeia)).toBe(3);
    expect(profundidadeDaCadeia(4, cadeia)).toBe(5);
  });

  it('para em 5, como o rastreio do legado, mesmo com cadeia mais longa', () => {
    expect(PROFUNDIDADE_MAXIMA_DA_CADEIA).toBe(5);
    expect(profundidadeDaCadeia(6, cadeia)).toBe(5);
  });

  it('cadeia circular nao trava e para no maximo', () => {
    expect(profundidadeDaCadeia(7, new Map([[7, 7]]))).toBe(5);
  });
});
