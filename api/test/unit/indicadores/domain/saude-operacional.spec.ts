import {
  arredondarMeioParaPar,
  avaliarSaudeOperacional,
  classificarRisco,
  type IndicadoresDaJanela,
  pontuacaoDeRisco,
  saudeOperacionalDaJanela,
  type SnapshotAvaliado,
} from '@/modules/indicadores/domain';

const semRisco: IndicadoresDaJanela = {
  mediaOee: 95,
  mediaDelay: 0,
  mediaSpeedLoss: 0,
  mediaWaste: 0,
  qtdVermelhos: 0,
  qtdAmarelos: 0,
  qtdOverrides: 0,
};

const com = (ajuste: Partial<IndicadoresDaJanela>) => pontuacaoDeRisco({ ...semRisco, ...ajuste });

describe('pontuacaoDeRisco', () => {
  it('janela sem nenhum sinal de risco pontua zero', () => {
    expect(pontuacaoDeRisco(semRisco)).toBe(0);
  });

  it.each([
    [74.99, 40],
    [75, 20],
    [84.99, 20],
    [85, 5],
    [89.99, 5],
    [90, 0],
  ])('OEE medio %p soma %p', (mediaOee, pontos) => {
    expect(com({ mediaOee })).toBe(pontos);
  });

  it.each([
    [5, 0],
    [5.01, 10],
    [8, 10],
    [8.01, 20],
  ])('Delay medio %p soma %p', (mediaDelay, pontos) => {
    expect(com({ mediaDelay })).toBe(pontos);
  });

  it.each([
    [3.5, 0],
    [3.51, 7],
    [6, 7],
    [6.01, 15],
  ])('Speed Loss medio %p soma %p', (mediaSpeedLoss, pontos) => {
    expect(com({ mediaSpeedLoss })).toBe(pontos);
  });

  it.each([
    [2, 0],
    [2.01, 8],
    [4, 8],
    [4.01, 15],
  ])('Waste medio %p soma %p', (mediaWaste, pontos) => {
    expect(com({ mediaWaste })).toBe(pontos);
  });

  it.each([
    [1, 0],
    [2, 12],
    [3, 12],
    [4, 25],
  ])('%p semaforos vermelhos somam %p', (qtdVermelhos, pontos) => {
    expect(com({ qtdVermelhos })).toBe(pontos);
  });

  it.each([
    [5, 0],
    [6, 10],
  ])('%p semaforos amarelos somam %p', (qtdAmarelos, pontos) => {
    expect(com({ qtdAmarelos })).toBe(pontos);
  });

  it.each([
    [2, 0],
    [3, 10],
  ])('%p overrides somam %p', (qtdOverrides, pontos) => {
    expect(com({ qtdOverrides })).toBe(pontos);
  });
});

describe('classificarRisco', () => {
  it.each([
    [14, 'ESTAVEL_N1'],
    [15, 'OBSERVACAO_N2'],
    [34, 'OBSERVACAO_N2'],
    [35, 'ATENCAO_REVISAR_N3'],
    [59, 'ATENCAO_REVISAR_N3'],
    [60, 'CRITICO_ESCALONAR_N4'],
  ])('pontuacao %p e %s', (pontuacao, saude) => {
    expect(classificarRisco(pontuacao)).toBe(saude);
  });
});

describe('avaliarSaudeOperacional', () => {
  it('soma os sinais e classifica: OEE baixo com Delay alto ja e critico', () => {
    expect(avaliarSaudeOperacional({ ...semRisco, mediaOee: 70, mediaDelay: 9 })).toBe(
      'CRITICO_ESCALONAR_N4',
    );
  });
});

describe('arredondarMeioParaPar', () => {
  it.each([
    [0.125, 0.12],
    [0.375, 0.38],
    [74.9955, 75],
    [1.234, 1.23],
    [-0.125, -0.12],
  ])(
    'arredonda %p para %p em duas casas, empatando para o par como o Math.Round do .NET',
    (valor, esperado) => {
      expect(arredondarMeioParaPar(valor, 2)).toBe(esperado);
    },
  );
});

describe('saudeOperacionalDaJanela', () => {
  const snapshot = (ajuste: Partial<SnapshotAvaliado> = {}): SnapshotAvaliado => ({
    oee: 95,
    delay: 1,
    speedLoss: 1,
    waste: 1,
    kpis: [],
    ...ajuste,
  });

  it('sem snapshots nao ha saude a avaliar', () => {
    expect(saudeOperacionalDaJanela([])).toBeNull();
  });

  it('media que arredonda para 75 nao conta como OEE abaixo de 75', () => {
    expect(saudeOperacionalDaJanela([snapshot({ oee: 74.994 }), snapshot({ oee: 74.997 })])).toBe(
      'OBSERVACAO_N2',
    );
  });

  it('conta semaforos e overrides de todos os KPIs de todos os snapshots', () => {
    const kpis = [
      { semaforo: 'VERMELHO', overrideValor: 1 },
      { semaforo: 'VERMELHO', overrideValor: null },
      { semaforo: 'AMARELO', overrideValor: 2 },
    ] as const;

    expect(saudeOperacionalDaJanela([snapshot({ kpis }), snapshot({ kpis })])).toBe(
      'ATENCAO_REVISAR_N3',
    );
  });
});
