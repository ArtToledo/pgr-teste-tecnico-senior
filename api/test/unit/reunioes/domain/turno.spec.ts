import { Turno } from '@/modules/reunioes/domain';

describe('Turno', () => {
  it.each([
    ['A', 'MANHA'],
    ['manha', 'MANHA'],
    [' b ', 'TARDE'],
    ['TARDE', 'TARDE'],
    ['c', 'NOITE'],
    ['Noite', 'NOITE'],
  ])('reconhece %p como %s', (texto, nome) => {
    expect(Turno.de(texto)?.nome).toBe(nome);
  });

  it.each([null, undefined, '', 'D', 'MANHÃ', 'madrugada'])(
    'nao reconhece %p, e o filtro e ignorado como no legado',
    (texto) => {
      expect(Turno.de(texto)).toBeNull();
    },
  );

  it.each([
    [5, false],
    [6, true],
    [13, true],
    [14, false],
  ])('manha (6h as 14h) contem a hora %p: %p', (hora, contem) => {
    expect(Turno.MANHA.contemHora(hora)).toBe(contem);
  });

  it.each([
    [13, false],
    [14, true],
    [21, true],
    [22, false],
  ])('tarde (14h as 22h) contem a hora %p: %p', (hora, contem) => {
    expect(Turno.TARDE.contemHora(hora)).toBe(contem);
  });

  it.each([
    [21, false],
    [22, true],
    [23, true],
    [0, true],
    [5, true],
    [6, false],
  ])('noite (22h as 6h) atravessa a meia-noite e contem a hora %p: %p', (hora, contem) => {
    expect(Turno.NOITE.contemHora(hora)).toBe(contem);
  });

  it('expoe a faixa para o adaptador montar o filtro no banco', () => {
    expect(Turno.NOITE).toMatchObject({ horaInicial: 22, horaFinal: 6, atravessaMeiaNoite: true });
    expect(Turno.MANHA.atravessaMeiaNoite).toBe(false);
  });
});
