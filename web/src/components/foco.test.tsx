import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { BarraDeFiltros, Selecao } from './Campos';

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
