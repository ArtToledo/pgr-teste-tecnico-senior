import { Indicador, MedicaoDeIndicador, resolverMetaDoPeriodo } from '@/modules/indicadores/domain';

const delay = Indicador.restaurar({
  id: 1,
  nome: 'Delay',
  unidade: '%',
  meta: 8,
  limiteVerde: 4,
  limiteAmarelo: 8,
});

describe('MedicaoDeIndicador', () => {
  it('sem override, o valor efetivo e o real', () => {
    const medicao = MedicaoDeIndicador.restaurar({ real: 7.05, overrideValor: null });

    expect(medicao.overrideValor).toBeNull();
    expect(medicao.valorEfetivo).toBe(7.05);
  });

  it('override com ponto decimal substitui o real, como no legado', () => {
    const medicao = MedicaoDeIndicador.restaurar({ real: 7.05, overrideValor: '4.49' });

    expect(medicao.overrideValor).toBe(4.49);
    expect(medicao.valorEfetivo).toBe(4.49);
  });

  it('override com virgula e lido como decimal, divergencia declarada do legado, que leria 449', () => {
    const medicao = MedicaoDeIndicador.restaurar({ real: 7.05, overrideValor: '4,49' });

    expect(medicao.overrideValor).toBe(4.49);
    expect(medicao.valorEfetivo).toBe(4.49);
  });

  it.each(['', '   ', 'sem leitura'])('override %p que nao e numero e ignorado', (override) => {
    const medicao = MedicaoDeIndicador.restaurar({ real: 7.05, overrideValor: override });

    expect(medicao.overrideValor).toBeNull();
    expect(medicao.valorEfetivo).toBe(7.05);
  });

  it('override zero e um override valido', () => {
    expect(MedicaoDeIndicador.restaurar({ real: 7, overrideValor: '0' }).valorEfetivo).toBe(0);
  });

  it('real ausente vale zero, como no legado', () => {
    expect(MedicaoDeIndicador.restaurar({ real: null, overrideValor: null }).real).toBe(0);
  });
});

describe('resolverMetaDoPeriodo', () => {
  it('usa a meta cadastrada para o periodo, com ponto decimal como o legado', () => {
    expect(resolverMetaDoPeriodo({ valor: '7.5', tipoPeriodo: 'MES' }, delay)).toEqual({
      meta: 7.5,
      tipoPeriodo: 'MES',
    });
  });

  it('meta cadastrada com virgula e lida como decimal, divergencia declarada do legado, que leria 75', () => {
    expect(resolverMetaDoPeriodo({ valor: '7,5', tipoPeriodo: 'MES' }, delay).meta).toBe(7.5);
  });

  it('meta cadastrada que nao e numero cai na meta do indicador', () => {
    expect(resolverMetaDoPeriodo({ valor: 'a definir', tipoPeriodo: 'DIA' }, delay).meta).toBe(8);
  });

  it('meta cadastrada que nao e numero e indicador desconhecido resultam em zero', () => {
    expect(resolverMetaDoPeriodo({ valor: 'x', tipoPeriodo: 'DIA' }, null).meta).toBe(0);
  });

  it('tipo de periodo em branco vira DIA', () => {
    expect(resolverMetaDoPeriodo({ valor: '8', tipoPeriodo: '  ' }, delay).tipoPeriodo).toBe('DIA');
  });

  it('sem meta cadastrada, usa a meta do indicador e o periodo DIA', () => {
    expect(resolverMetaDoPeriodo(null, delay)).toEqual({ meta: 8, tipoPeriodo: 'DIA' });
  });

  it('sem meta cadastrada e sem indicador, a meta e zero', () => {
    expect(resolverMetaDoPeriodo(null, null)).toEqual({ meta: 0, tipoPeriodo: 'DIA' });
  });
});
