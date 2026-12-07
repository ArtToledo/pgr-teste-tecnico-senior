import { tendenciaDoSnapshot } from '@/modules/indicadores/domain';

describe('tendenciaDoSnapshot', () => {
  it('le a chave tendencia do kpi_json', () => {
    expect(tendenciaDoSnapshot('{"tendencia":"MELHORA"}', 80, null)).toBe('MELHORA');
  });

  it('sem tendencia, le a chave trend', () => {
    expect(tendenciaDoSnapshot('{"trend":"QUEDA"}', 80, null)).toBe('QUEDA');
  });

  it('tendencia presente tem precedencia sobre trend, mesmo em branco', () => {
    expect(tendenciaDoSnapshot('{"tendencia":"","trend":"QUEDA"}', 80, null)).toBe('ESTAVEL');
  });

  it('devolve o texto como veio, sem validar o vocabulario', () => {
    expect(tendenciaDoSnapshot('{"tendencia":"subindo"}', 80, null)).toBe('subindo');
  });

  it.each([null, '', '   ', '{}', '[]', '"MELHORA"', '42', 'null', '{"tendencia":null}'])(
    'kpi_json %p sem tendencia legivel resulta em ESTAVEL',
    (kpiJson) => {
      expect(tendenciaDoSnapshot(kpiJson, 80, 70)).toBe('ESTAVEL');
    },
  );

  describe('JSON invalido cai na variacao do OEE em relacao ao snapshot anterior da lista', () => {
    it.each([
      [80.51, 'MELHORA'],
      [80.5, 'ESTAVEL'],
      [79.5, 'ESTAVEL'],
      [79.49, 'QUEDA'],
    ])('com OEE anterior 80, OEE atual %p resulta em %s', (oeeAtual, esperado) => {
      expect(tendenciaDoSnapshot('{invalido', oeeAtual, 80)).toBe(esperado);
    });

    it('no primeiro snapshot da lista, sem anterior, fica ESTAVEL', () => {
      expect(tendenciaDoSnapshot('{invalido', 99, null)).toBe('ESTAVEL');
    });

    it('tendencia que nao e texto tambem cai na variacao do OEE, como no legado', () => {
      expect(tendenciaDoSnapshot('{"tendencia":1}', 90, 80)).toBe('MELHORA');
    });
  });
});
