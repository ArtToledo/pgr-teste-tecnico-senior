import {
  ehLiderPresente,
  nivelDeAlerta,
  type OcorrenciasDaReuniao,
  pilarMaisDemorado,
  planoEmAberto,
  planoVermelho,
  resumirPresenca,
} from '@/modules/reunioes/domain';

describe('ehLiderPresente', () => {
  it.each(['Facilitador', 'Lider de turno', 'lider', 'Coordenador de Área', 'COORDENACAO'])(
    'papel %p presente conta como lideranca',
    (papel) => {
      expect(ehLiderPresente({ presente: true, papel })).toBe(true);
    },
  );

  it.each(['Secretário', 'Participante', 'Especialista', '', null])(
    'papel %p nao conta como lideranca',
    (papel) => {
      expect(ehLiderPresente({ presente: true, papel })).toBe(false);
    },
  );

  it('Líder com acento nao contem LIDER e nao conta, como no legado', () => {
    expect(ehLiderPresente({ presente: true, papel: 'Líder de turno' })).toBe(false);
  });

  it('lider ausente nao conta', () => {
    expect(ehLiderPresente({ presente: false, papel: 'Facilitador' })).toBe(false);
  });

  it('presenca nula conta como ausencia, como no legado', () => {
    expect(ehLiderPresente({ presente: null, papel: 'Facilitador' })).toBe(false);
  });
});

describe('resumirPresenca', () => {
  it('conta participantes, presentes, ausentes e lideres presentes', () => {
    expect(
      resumirPresenca([
        { presente: true, papel: 'Facilitador' },
        { presente: true, papel: 'Secretário' },
        { presente: false, papel: 'Coordenador' },
        { presente: null, papel: 'Participante' },
      ]),
    ).toEqual({ participantes: 4, presentes: 2, ausentes: 2, lideresPresentes: 1 });
  });

  it('lista vazia zera tudo', () => {
    expect(resumirPresenca([])).toEqual({
      participantes: 0,
      presentes: 0,
      ausentes: 0,
      lideresPresentes: 0,
    });
  });
});

describe('plano de acao em aberto e vermelho', () => {
  it.each([
    [{ concluido: false, status: 'EM_ANDAMENTO', semaforo: 'VERDE' }, true],
    [{ concluido: false, status: 'NAO_INICIADO', semaforo: null }, true],
    [{ concluido: null, status: null, semaforo: null }, true],
    [{ concluido: true, status: 'EM_ANDAMENTO', semaforo: 'VERMELHO' }, false],
    [{ concluido: false, status: 'CONCLUIDO', semaforo: 'VERMELHO' }, false],
    [{ concluido: false, status: 'cancelado', semaforo: 'VERMELHO' }, false],
  ])('%p esta em aberto: %p', (plano, aberto) => {
    expect(planoEmAberto(plano)).toBe(aberto);
  });

  it('vermelho so conta em plano aberto, sem caixa', () => {
    expect(planoVermelho({ concluido: false, status: 'EM_ANDAMENTO', semaforo: 'vermelho' })).toBe(
      true,
    );
    expect(planoVermelho({ concluido: true, status: 'EM_ANDAMENTO', semaforo: 'VERMELHO' })).toBe(
      false,
    );
    expect(planoVermelho({ concluido: false, status: 'EM_ANDAMENTO', semaforo: 'AMARELO' })).toBe(
      false,
    );
  });
});

describe('nivelDeAlerta', () => {
  const tranquila: OcorrenciasDaReuniao = {
    totalPiaps: 0,
    totalTop3: 0,
    totalPlanosAbertos: 0,
    totalPlanosVermelhos: 0,
  };

  it.each([
    [{}, 'NORMAL'],
    [{ totalTop3: 1 }, 'NORMAL'],
    [{ totalTop3: 2 }, 'ALTO'],
    [{ totalPlanosVermelhos: 1 }, 'NORMAL'],
    [{ totalPlanosVermelhos: 2 }, 'ALTO'],
    [{ totalPiaps: 2 }, 'NORMAL'],
    [{ totalPiaps: 3 }, 'MODERADO'],
    [{ totalPlanosAbertos: 2 }, 'NORMAL'],
    [{ totalPlanosAbertos: 3 }, 'MODERADO'],
    [{ totalPiaps: 5, totalTop3: 2 }, 'ALTO'],
  ])('com %p o alerta e %s', (ajuste, alerta) => {
    expect(nivelDeAlerta({ ...tranquila, ...ajuste })).toBe(alerta);
  });
});

describe('pilarMaisDemorado', () => {
  it('escolhe o pilar com mais segundos de cronometro', () => {
    expect(
      pilarMaisDemorado([
        { descricao: 'Segurança', timerSegundos: 120 },
        { descricao: 'Qualidade', timerSegundos: 300 },
        { descricao: 'Custo', timerSegundos: 90 },
      ]),
    ).toBe('Qualidade');
  });

  it('no empate fica o primeiro da lista', () => {
    expect(
      pilarMaisDemorado([
        { descricao: 'Segurança', timerSegundos: 300 },
        { descricao: 'Qualidade', timerSegundos: 300 },
      ]),
    ).toBe('Segurança');
  });

  it('pilar com cronometro zerado ainda pode ser o mais demorado', () => {
    expect(pilarMaisDemorado([{ descricao: 'Gente', timerSegundos: 0 }])).toBe('Gente');
  });

  it('sem pilares devolve texto vazio', () => {
    expect(pilarMaisDemorado([])).toBe('');
  });
});
