import { Indicador, interpretarDecimal } from '@/modules/indicadores/domain';

const delay = Indicador.restaurar({
  id: 1,
  nome: 'Delay',
  unidade: '%',
  meta: 8,
  limiteVerde: 4,
  limiteAmarelo: 8,
});

const oee = Indicador.restaurar({
  id: 4,
  nome: 'OEE',
  unidade: '%',
  meta: 85,
  limiteVerde: 85,
  limiteAmarelo: 75,
});

describe('interpretarDecimal', () => {
  it.each([
    ['12.5', 12.5],
    [' 7 ', 7],
    ['8', 8],
  ])('le %p como %p, com ponto decimal como o legado', (texto, esperado) => {
    expect(interpretarDecimal(texto)).toBe(esperado);
  });

  it.each([
    ['12,5', 12.5],
    ['1,5', 1.5],
    ['-3,25', -3.25],
    [',5', 0.5],
  ])(
    'le %p como %p: virgula e separador decimal, divergencia declarada do legado, que a le como milhar',
    (texto, esperado) => {
      expect(interpretarDecimal(texto)).toBe(esperado);
    },
  );

  it.each([
    ['1e2', 'o legado le 100'],
    ['(5)', 'o legado le -5'],
    ['5-', 'o legado le -5'],
    ['Infinity', 'o legado le Infinity'],
  ])(
    'ignora %p, que o NumberStyles.Any do legado aceitaria (%s): divergencia declarada',
    (texto) => {
      expect(interpretarDecimal(texto)).toBeNull();
    },
  );

  it.each([null, undefined, '', '   ', 'abc', '12a', '1.234,5', '1,2,3', 'NaN'])(
    'ignora %p, que nao e numero nem no legado',
    (texto) => {
      expect(interpretarDecimal(texto)).toBeNull();
    },
  );
});

describe('Indicador', () => {
  it('OEE e o indicador em que maior e melhor', () => {
    expect(oee.direcao).toBe('MAIOR_E_MELHOR');
  });

  it.each(['Delay', 'Speed Loss', 'Waste', 'oee'])(
    '%s e indicador em que menor e melhor (o nome e comparado exatamente)',
    (nome) => {
      expect(
        Indicador.restaurar({
          id: 1,
          nome,
          unidade: '%',
          meta: 1,
          limiteVerde: 1,
          limiteAmarelo: 2,
        }).direcao,
      ).toBe('MENOR_E_MELHOR');
    },
  );

  it('limite, meta e unidade ausentes valem zero e %, como no legado', () => {
    const semLimites = Indicador.restaurar({
      id: 9,
      nome: 'Waste',
      unidade: null,
      meta: null,
      limiteVerde: null,
      limiteAmarelo: null,
    });

    expect(semLimites).toMatchObject({ unidade: '%', meta: 0, limiteVerde: 0, limiteAmarelo: 0 });
  });

  describe('semaforo quando menor e melhor (Delay: verde ate 4, amarelo ate 8)', () => {
    it.each([
      [3.99, 'VERDE'],
      [4, 'VERDE'],
      [4.01, 'AMARELO'],
      [8, 'AMARELO'],
      [8.01, 'VERMELHO'],
    ])('valor %p fica %s', (valor, cor) => {
      expect(delay.classificar(valor)).toBe(cor);
    });
  });

  describe('semaforo quando maior e melhor (OEE: verde a partir de 85, amarelo a partir de 75)', () => {
    it.each([
      [85.01, 'VERDE'],
      [85, 'VERDE'],
      [84.99, 'AMARELO'],
      [75, 'AMARELO'],
      [74.99, 'VERMELHO'],
    ])('valor %p fica %s', (valor, cor) => {
      expect(oee.classificar(valor)).toBe(cor);
    });
  });

  it('OEE acima da meta e verde no resumo tambem: a regra invertida do legado foi corrigida', () => {
    expect(oee.classificar(90)).toBe('VERDE');
    expect(oee.classificar(60)).toBe('VERMELHO');
  });
});
