import {
  classificarStatusDeTempo,
  NivelHierarquico,
  ordemDoNivel,
  tempoEsperadoDoNivel,
} from '@/modules/reunioes/domain';

describe('NivelHierarquico', () => {
  it.each([
    ['N1', 1],
    ['n3', 3],
    [' N5 ', 5],
  ])('reconhece %p com ordem %p, ignorando caixa e espacos', (texto, ordem) => {
    expect(NivelHierarquico.de(texto)?.ordem).toBe(ordem);
  });

  it('normaliza o codigo', () => {
    expect(NivelHierarquico.de(' n2')?.codigo).toBe('N2');
  });

  it.each([null, undefined, '', 'N0', 'N6', 'N', 'X1', 'N1 N2'])('nao reconhece %p', (texto) => {
    expect(NivelHierarquico.de(texto)).toBeNull();
  });

  it('ordem de nivel nao reconhecido e zero', () => {
    expect(ordemDoNivel('N9')).toBe(0);
    expect(ordemDoNivel('N4')).toBe(4);
  });
});

describe('tempoEsperadoDoNivel', () => {
  it.each([
    ['N1', 600],
    ['N2', 900],
    ['N3', 1200],
    ['N4', 1800],
    ['N5', 2400],
  ])('%s espera %p segundos', (nivel, segundos) => {
    expect(tempoEsperadoDoNivel(nivel)).toBe(segundos);
  });

  it.each([null, '', 'N9'])('nivel %p nao reconhecido espera 900 segundos', (nivel) => {
    expect(tempoEsperadoDoNivel(nivel)).toBe(900);
  });
});

describe('classificarStatusDeTempo (N1 espera 600 segundos)', () => {
  it.each([
    [null, 'NO_PRAZO'],
    [0, 'NO_PRAZO'],
    [-10, 'NO_PRAZO'],
    [1, 'MUITO_CURTA'],
    [199, 'MUITO_CURTA'],
    [200, 'NO_PRAZO'],
    [600, 'NO_PRAZO'],
    [601, 'ACIMA_DO_PREVISTO'],
    [900, 'ACIMA_DO_PREVISTO'],
    [901, 'ESTOURO_CRITICO'],
  ])('cronometro em %p segundos e %s', (segundos, status) => {
    expect(classificarStatusDeTempo(segundos, 'N1')).toBe(status);
  });

  it('usa o tempo esperado do proprio nivel: 1300 segundos em N3 ja passou do previsto', () => {
    expect(classificarStatusDeTempo(1300, 'N3')).toBe('ACIMA_DO_PREVISTO');
    expect(classificarStatusDeTempo(1300, 'N4')).toBe('NO_PRAZO');
  });
});
