import { describe, expect, it } from 'vitest';
import { umKpi, umResumo, umSnapshot } from '../test/contrato';
import { calcularEscala } from '../components/GraficoSerie';
import { lerKpis } from './painel';
import { pilaresEmOrdem, pilarMaisDemorado, presencaDoResumo } from './resumo';

describe('lerKpis', () => {
  const snapshots = [
    umSnapshot({ id: 30, periodo: '2026-12-31', delay: 3, kpis: [umKpi({ medicao_id: 5 })] }),
    umSnapshot({ id: 20, periodo: '2026-12-30', delay: 2 }),
    umSnapshot({
      id: 10,
      periodo: '2026-12-30',
      delay: 1,
      kpis: [umKpi({ medicao_id: 9, nome: 'OEE', valor_efetivo: 90 })],
    }),
  ];

  it('poe a serie em ordem cronologica, desempatando o mesmo dia pelo id', () => {
    const delay = lerKpis(snapshots)[0];

    expect(delay?.serie.map((ponto) => ponto.valor)).toEqual([1, 2, 3]);
    expect(delay?.valorAtual).toBe(3);
    expect(delay?.periodoAtual).toBe('2026-12-31');
  });

  it('procura a ultima medicao do indicador nos snapshots anteriores quando falta no atual', () => {
    const [delay, , waste, oee] = lerKpis(snapshots);

    expect(delay?.ultimaMedicao?.medicao_id).toBe(5);
    expect(oee?.ultimaMedicao?.valor_efetivo).toBe(90);
    expect(waste?.ultimaMedicao).toBeUndefined();
  });

  it('devolve vazio sem snapshots', () => {
    expect(lerKpis([])).toEqual([]);
  });
});

describe('calcularEscala', () => {
  it('nao inventa eixo negativo para valores que nunca sao negativos', () => {
    expect(calcularEscala([0.2, 7.4]).minimo).toBe(0);
  });

  it('abre folga quando a serie e constante', () => {
    expect(calcularEscala([85, 85])).toEqual({ minimo: 76.5, maximo: 93.5 });
  });
});

describe('resumo', () => {
  it('ordena pilares pela ordem do pilar, nao pela ordem da resposta', () => {
    expect(pilaresEmOrdem(umResumo().pilares).map((pilar) => pilar.descricao)).toEqual([
      'Segurança',
      'Qualidade',
      'Entrega',
    ]);
  });

  it('usa pilar_mais_demorado da API quando vem', () => {
    expect(pilarMaisDemorado(umResumo({ pilar_mais_demorado: 'Entrega' }))).toBe('Entrega');
  });

  it('sem o campo aditivo, calcula o mais demorado e mantem o primeiro no empate como o legado', () => {
    expect(pilarMaisDemorado(umResumo())).toBe('Qualidade');
    expect(pilarMaisDemorado(umResumo({ pilares: [] }))).toBeUndefined();
  });

  it('presenca prefere os campos aditivos e cai na contagem dos participantes', () => {
    expect(presencaDoResumo(umResumo())).toEqual({ presentes: 1, ausentes: 1 });
    expect(presencaDoResumo(umResumo({ presentes: 5, ausentes: 0 }))).toEqual({
      presentes: 5,
      ausentes: 0,
    });
  });
});
