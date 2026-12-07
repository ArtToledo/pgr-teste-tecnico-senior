import {
  classificarPrioridade,
  maiorNivelAtingido,
  pontuacaoDoPiap,
  prioridadeDoPiap,
  type SinaisDoPiap,
} from '@/modules/ocorrencias/domain';

const semSinais: SinaisDoPiap = {
  top3: false,
  goAndSee: false,
  suporteSolicitado: false,
  status: 'ABERTO',
  impacto: null,
  destinosEscalonados: [],
};

const pontos = (ajuste: Partial<SinaisDoPiap>) => pontuacaoDoPiap({ ...semSinais, ...ajuste });

describe('maiorNivelAtingido', () => {
  it('sem escalonamento, o PIAP esta no N1', () => {
    expect(maiorNivelAtingido([])).toBe(1);
  });

  it('e o maior destino da cadeia', () => {
    expect(maiorNivelAtingido(['N2', 'N4', 'N3'])).toBe(4);
  });

  it('destino nulo conta como N2, como no legado', () => {
    expect(maiorNivelAtingido([null])).toBe(2);
  });

  it('destino nao reconhecido nao muda o nivel', () => {
    expect(maiorNivelAtingido(['N9'])).toBe(1);
  });
});

describe('pontuacaoDoPiap', () => {
  it('PIAP sem nenhum sinal pontua zero', () => {
    expect(pontuacaoDoPiap(semSinais)).toBe(0);
  });

  it.each([
    [{ top3: true }, 35],
    [{ goAndSee: true }, 20],
    [{ suporteSolicitado: true }, 25],
  ])('marcador %p soma %p', (ajuste, esperado) => {
    expect(pontos(ajuste)).toBe(esperado);
  });

  it.each([
    [['N2'], 10],
    [['N2', 'N2'], 20],
    [['N2', 'N2', 'N2'], 30],
  ])('escalonamentos %p somam %p pela quantidade', (destinosEscalonados, esperado) => {
    expect(pontos({ destinosEscalonados })).toBe(esperado);
  });

  it.each([
    [['N3'], 10 + 15],
    [['N4'], 10 + 25],
    [['N5'], 10 + 25],
  ])('alcancar %p soma tambem pelo nivel: %p no total', (destinosEscalonados, esperado) => {
    expect(pontos({ destinosEscalonados })).toBe(esperado);
  });

  it.each([
    ['Parada de linha', 25],
    ['Risco de segurança', 25],
    ['Situação crítica', 0],
    ['Situacao critica', 25],
    ['Perda de velocidade', 10],
    ['Impacto em perda de ritmo/qualidade', 10],
    ['Desvio de qualidade com parada', 25],
    ['Sem impacto relevante', 0],
    ['', 0],
  ])('impacto %p soma %p', (impacto, esperado) => {
    expect(pontos({ impacto })).toBe(esperado);
  });

  it.each(['FECHADO', 'concluido', ' RESOLVIDO '])(
    'status encerrado %p divide a pontuacao por 4, com divisao inteira',
    (status) => {
      expect(pontos({ top3: true, goAndSee: true, suporteSolicitado: true, status })).toBe(20);
    },
  );

  it('status em aberto nao reduz a pontuacao', () => {
    expect(pontos({ top3: true, status: 'EM_TRATATIVA' })).toBe(35);
  });
});

describe('prioridadeDoPiap', () => {
  it.each([
    [{}, 'P3_ROTINA'],
    [{ goAndSee: true, destinosEscalonados: ['N2'] }, 'P2_MEDIA'],
    [{ top3: true, impacto: 'perda' }, 'P2_MEDIA'],
    [{ top3: true, goAndSee: true }, 'P1_ALTA'],
    [{ top3: true, suporteSolicitado: true, impacto: 'perda' }, 'P1_ALTA'],
    [{ top3: true, goAndSee: true, suporteSolicitado: true }, 'P0_IMEDIATA'],
  ])('%p e %s', (ajuste, prioridade) => {
    expect(prioridadeDoPiap({ ...semSinais, ...ajuste })).toBe(prioridade);
  });

  it.each([
    [29, 'P3_ROTINA'],
    [30, 'P2_MEDIA'],
    [54, 'P2_MEDIA'],
    [55, 'P1_ALTA'],
    [79, 'P1_ALTA'],
    [80, 'P0_IMEDIATA'],
  ])('pontuacao %p e %s', (pontuacao, prioridade) => {
    expect(classificarPrioridade(pontuacao)).toBe(prioridade);
  });
});
