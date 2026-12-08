import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { comConsultas, respostas } from '../test/consultas';
import { umaPagina, umEscalonamento, umPiap } from '../test/contrato';
import { TelaEscalonamentos } from './TelaEscalonamentos';
import { TelaPiaps } from './TelaPiaps';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TelaPiaps', () => {
  it('liga o PIAP a reuniao quando a API informa o id', async () => {
    respostas([200, umaPagina([umPiap({ reuniao_id: 2 })])]);

    comConsultas(<TelaPiaps filtro={{}} paginacao={{}} />);

    expect(await screen.findByRole('link', { name: 'Reunião #2' })).toHaveAttribute(
      'href',
      '/reunioes/2',
    );
  });

  it('nao gera link nem numero quando a API manda 0 no lugar de reuniao e planta nulas', async () => {
    respostas([200, umaPagina([umPiap({ reuniao_id: 0, planta_id: 0 })])]);

    comConsultas(<TelaPiaps filtro={{}} paginacao={{}} />);

    expect(await screen.findByText('Reunião não informada')).toBeInTheDocument();
    expect(screen.getByText('Planta não informada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Reunião #0/ })).toBeNull();
    expect(screen.queryByText(/#0\b/)).toBeNull();
  });
});

describe('TelaEscalonamentos', () => {
  it('nao mostra PIAP #0 nem Planta #0 quando a API manda 0 no lugar de nulo', async () => {
    respostas([
      200,
      umaPagina([
        umEscalonamento({
          piap_id: 0,
          piap_resumo: { problema: null, status: null, planta_id: 0 },
        }),
      ]),
    ]);

    comConsultas(<TelaEscalonamentos filtro={{}} paginacao={{}} />);

    expect(await screen.findByText('PIAP não informado')).toBeInTheDocument();
    expect(screen.getByText(/Planta não informada/)).toBeInTheDocument();
    expect(screen.queryByText(/#0\b/)).toBeNull();
  });
});
