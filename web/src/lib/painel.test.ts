import { describe, expect, it } from 'vitest';
import { umKpi, umSnapshot } from '../test/contrato';
import { calcularEscala } from '../components/GraficoSerie';
import { lerKpis, medicoesPorDia } from './painel';

describe('lerKpis', () => {
  const snapshotsDaApi = [
    umSnapshot({ id: 30, periodo: '2026-12-31', delay: 3 }),
    umSnapshot({ id: 20, periodo: '2026-12-30', delay: 2 }),
    umSnapshot({ id: 10, periodo: '2026-12-30', delay: 1 }),
  ];

  it('le o valor atual do primeiro snapshot, que a API devolve como o mais recente', () => {
    const delay = lerKpis(snapshotsDaApi)[0];

    expect(delay?.definicao.nome).toBe('Delay');
    expect(delay?.valorAtual).toBe(3);
  });

  it('monta a serie do mais antigo ao mais recente invertendo a ordem da API, sem reordenar', () => {
    const delay = lerKpis(snapshotsDaApi)[0];

    expect(delay?.serie.map((ponto) => ponto.valor)).toEqual([1, 2, 3]);
  });

  it('so carrega campos do snapshot, sem semaforo nem meta de medicao', () => {
    const [delay] = lerKpis([umSnapshot({ kpis: [umKpi({ semaforo: 'VERMELHO' })] })]);

    expect(Object.keys(delay ?? {}).sort()).toEqual(['definicao', 'serie', 'valorAtual']);
  });

  it('devolve vazio sem snapshots', () => {
    expect(lerKpis([])).toEqual([]);
  });
});

describe('medicoesPorDia', () => {
  it('mostra uma vez as medicoes do dia que a API repete em cada snapshot do mesmo dia', () => {
    const doDia31 = [umKpi({ medicao_id: 1 }), umKpi({ medicao_id: 2 })];
    const doDia30 = [umKpi({ medicao_id: 3 })];

    expect(
      medicoesPorDia([
        umSnapshot({ id: 3, periodo: '2026-12-31', kpis: doDia31 }),
        umSnapshot({ id: 2, periodo: '2026-12-31', kpis: doDia31 }),
        umSnapshot({ id: 1, periodo: '2026-12-30', kpis: doDia30 }),
      ]),
    ).toEqual([
      { periodo: '2026-12-31', medicoes: doDia31 },
      { periodo: '2026-12-30', medicoes: doDia30 },
    ]);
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
