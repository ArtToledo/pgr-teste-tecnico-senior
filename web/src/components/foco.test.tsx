import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { comConsultas, respostas } from '../test/consultas';
import { umaPaginaDeReunioes, umaReuniao } from '../test/contrato';
import { TelaReunioes } from '../telas/TelaReunioes';
import { BarraDeFiltros, Selecao } from './Campos';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('foco depois de carregar mais', () => {
  it('vai para o primeiro item novo quando o botao some na ultima pagina', async () => {
    respostas(
      [200, umaPaginaDeReunioes({ itens: [umaReuniao({ id: 10 })], proximo_cursor: 10 })],
      [200, umaPaginaDeReunioes({ itens: [umaReuniao({ id: 11 })], proximo_cursor: null })],
    );
    comConsultas(<TelaReunioes filtro={{}} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    const novo = await screen.findByRole('link', { name: 'Reunião #11' });
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
    expect(document.activeElement).toBe(novo.closest('li'));
  });

  it('vai para o primeiro item novo tambem quando ainda ha mais paginas', async () => {
    respostas(
      [200, umaPaginaDeReunioes({ itens: [umaReuniao({ id: 10 })], proximo_cursor: 10 })],
      [200, umaPaginaDeReunioes({ itens: [umaReuniao({ id: 11 })], proximo_cursor: 11 })],
    );
    comConsultas(<TelaReunioes filtro={{}} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    const novo = await screen.findByRole('link', { name: 'Reunião #11' });
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeInTheDocument();
    expect(document.activeElement).toBe(novo.closest('li'));
  });
});

function FiltroDeTeste() {
  const [valor, setValor] = useState('N1');

  return (
    <BarraDeFiltros aoLimpar={valor === '' ? undefined : () => setValor('')}>
      <Selecao
        rotulo="Nível"
        valor={valor}
        opcoes={[
          { valor: '', texto: 'Todos' },
          { valor: 'N1', texto: 'N1' },
        ]}
        aoMudar={setValor}
      />
    </BarraDeFiltros>
  );
}

describe('foco depois de limpar filtros', () => {
  it('vai para o primeiro campo do filtro quando o botao some', async () => {
    render(<FiltroDeTeste />);

    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText('Nível'));
  });
});
