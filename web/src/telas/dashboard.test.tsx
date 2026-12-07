import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { comConsultas, respostas } from '../test/consultas';
import { umDashboard, umKpi, umSnapshot } from '../test/contrato';
import { TelaDashboard } from './TelaDashboard';

afterEach(() => {
  vi.unstubAllGlobals();
});

const medicaoDeWaste = umKpi({
  medicao_id: 29007,
  indicador_id: 3,
  nome: 'Waste',
  real: 3.05,
  valor_efetivo: 3.05,
  meta: 5,
  tipo_periodo: 'MES',
  semaforo: 'AMARELO',
});

function painelComWasteDivergente() {
  return umDashboard({
    snapshots: [
      umSnapshot({ id: 9389, periodo: '2026-12-31', waste: 3.49, kpis: [medicaoDeWaste] }),
      umSnapshot({ id: 9007, periodo: '2026-12-31', waste: 6.43, kpis: [medicaoDeWaste] }),
    ],
  });
}

describe('TelaDashboard', () => {
  it('cartao do KPI mostra so o snapshot, sem semaforo nem efetivo de uma medicao', async () => {
    respostas([200, painelComWasteDivergente()]);

    comConsultas(<TelaDashboard plantaId={1} dias={undefined} />);

    const secao = await screen.findByRole('region', { name: /Snapshot mais recente/ });
    expect(secao).toHaveTextContent('Snapshot #9389 · 31/12/2026');
    const waste = within(secao).getByRole('listitem', { name: 'Waste' });
    expect(waste).toHaveTextContent('3,49%');
    expect(waste).not.toHaveTextContent('3,05%');
    expect(waste).not.toHaveTextContent(/Efetivo|Amarelo|Sem medição/);
  });

  it('medicoes do dia ficam numa secao propria, uma vez por dia', async () => {
    respostas([200, painelComWasteDivergente()]);

    comConsultas(<TelaDashboard plantaId={1} dias={undefined} />);

    const secao = await screen.findByRole('region', { name: /Medições por dia/ });
    const tabelas = within(secao).getAllByRole('table');
    expect(tabelas).toHaveLength(1);
    const linha = within(tabelas[0] as HTMLElement).getByRole('row', { name: /Waste/ });
    expect(linha).toHaveTextContent('3,05%');
    expect(linha).toHaveTextContent('Amarelo');
  });

  it('lista cada snapshot da janela com os quatro campos dele', async () => {
    respostas([200, painelComWasteDivergente()]);

    comConsultas(<TelaDashboard plantaId={1} dias={undefined} />);

    const secao = await screen.findByRole('region', { name: /Snapshots da janela/ });
    expect(within(secao).getByRole('row', { name: /#9389/ })).toHaveTextContent('3,49%');
    expect(within(secao).getByRole('row', { name: /#9007/ })).toHaveTextContent('6,43%');
  });
});
