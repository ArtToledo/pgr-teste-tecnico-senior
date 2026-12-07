import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rotuloNivelAlerta, rotuloSemaforo, rotuloStatusTempo } from '../lib/rotulos';
import { CampoPlanta } from './Campos';
import { ESCALA_DA_REGUA_SEGUNDOS, ReguaDeTempo, fracaoDaRegua } from './Cronometro';
import { EscadaDeNiveis, papelNaEscada } from './Escada';
import { segmentosDaFaixa } from './FaixaDePilares';
import { IndicadorDeNivel, posicaoDoNivel } from './Marca';
import { Sinal, Verificacao } from './Sinal';
import { Trilho } from './Trilho';

afterEach(() => {
  delete document.documentElement.dataset.tema;
});

describe('Sinal', () => {
  it('cada estado do semaforo tem glifo proprio, para nao depender so de cor', () => {
    const glifos = ['VERDE', 'AMARELO', 'VERMELHO'].map((codigo) => {
      const { container } = render(<Sinal rotulo={rotuloSemaforo(codigo)} />);
      return container.querySelector('.sinal')?.getAttribute('data-glifo');
    });
    expect(new Set(glifos).size).toBe(3);
  });

  it('leva o contexto para o leitor de tela sem mudar o texto visivel', () => {
    render(<Sinal rotulo={rotuloStatusTempo('ESTOURO_CRITICO')} contexto="Tempo" />);
    const sinal = screen.getByText('Estouro crítico');
    expect(sinal).toHaveTextContent('Tempo: Estouro crítico');
    expect(sinal).toHaveAttribute('data-tom', 'critico');
  });
});

describe('cor e sinal', () => {
  it('verde so aparece em semaforo; o normal dos demais estados fica em tinta', () => {
    expect(rotuloSemaforo('VERDE').tom).toBe('ok');
    expect(rotuloStatusTempo('NO_PRAZO').tom).toBe('neutro');
    expect(rotuloNivelAlerta('NORMAL').tom).toBe('neutro');
    expect(rotuloNivelAlerta('MODERADO').tom).toBe('atencao');
    expect(rotuloNivelAlerta('ALTO').tom).toBe('critico');
  });
});

describe('IndicadorDeNivel', () => {
  it.each([
    ['N1', 1],
    ['N3', 3],
    ['n5', 5],
    ['N9', 0],
  ])('%s acende %i tracos do simbolo', (nivel, acesos) => {
    const { container } = render(<IndicadorDeNivel nivel={nivel} />);
    expect(container.querySelectorAll('[data-aceso="true"]')).toHaveLength(acesos);
    expect(container.querySelectorAll('path')).toHaveLength(5);
    expect(posicaoDoNivel(nivel)).toBe(acesos);
  });

  it('tem nome para o leitor de tela', () => {
    render(<IndicadorDeNivel nivel="N4" />);
    expect(screen.getByText('N4')).toHaveTextContent('Nível N4');
  });
});

describe('ReguaDeTempo', () => {
  it('cobre uma hora: no limite enche, e um segundo acima marca que passou da regua', () => {
    expect(fracaoDaRegua(ESCALA_DA_REGUA_SEGUNDOS / 2)).toBe(0.5);
    expect(fracaoDaRegua(-10)).toBe(0);

    const { container, rerender } = render(
      <ReguaDeTempo segundos={ESCALA_DA_REGUA_SEGUNDOS} tom="neutro" />,
    );
    const regua = container.querySelector('.regua');
    expect(regua).toHaveAttribute('data-passou', 'false');
    expect(container.querySelector('.regua__tempo')).toHaveAttribute('width', '100.00%');

    rerender(<ReguaDeTempo segundos={ESCALA_DA_REGUA_SEGUNDOS + 1} tom="critico" />);
    expect(regua).toHaveAttribute('data-passou', 'true');
    expect(container.querySelector('.regua__tempo')).toHaveAttribute('width', '100.00%');
  });
});

describe('segmentosDaFaixa', () => {
  const pilares = [
    { pilar_id: 2, descricao: 'Qualidade', ordem: 2, timer_segundos: 300, observacao: '' },
    { pilar_id: 1, descricao: 'Segurança', ordem: 1, timer_segundos: 100, observacao: '' },
    { pilar_id: 3, descricao: 'Entrega', ordem: 3, timer_segundos: 300, observacao: '' },
  ];

  it('divide a faixa na proporcao dos segundos, na ordem em que a API devolve', () => {
    const segmentos = segmentosDaFaixa(pilares, 'Qualidade');
    expect(segmentos.map((s) => s.pilar.descricao)).toEqual(['Qualidade', 'Segurança', 'Entrega']);
    expect(segmentos.map((s) => Math.round(s.largura))).toEqual([43, 14, 43]);
    expect(segmentos.map((s) => Math.round(s.inicio))).toEqual([0, 43, 57]);
  });

  it('marca so o pilar que a API aponta como mais demorado, mesmo empatado', () => {
    const marcados = segmentosDaFaixa(pilares, 'Entrega').filter((s) => s.maisDemorado);
    expect(marcados.map((s) => s.pilar.descricao)).toEqual(['Entrega']);
    expect(segmentosDaFaixa(pilares, '').some((s) => s.maisDemorado)).toBe(false);
  });

  it('nao divide por zero quando nenhum pilar foi cronometrado', () => {
    const zerados = pilares.map((pilar) => ({ ...pilar, timer_segundos: 0 }));
    expect(segmentosDaFaixa(zerados, '').every((s) => s.largura === 0)).toBe(true);
  });
});

describe('EscadaDeNiveis', () => {
  it('marca origem, destino e o trecho percorrido entre eles', () => {
    const { container } = render(<EscadaDeNiveis origem="N2" destino="N5" />);
    const papeis = [...container.querySelectorAll('g[data-papel]')].map((g) =>
      g.getAttribute('data-papel'),
    );
    expect(papeis).toEqual(['fora', 'origem', 'percorrido', 'percorrido', 'destino']);
    expect(
      screen.getByRole('img', { name: 'Escada de níveis: de N2 para N5' }),
    ).toBeInTheDocument();
  });

  it('reabertura no mesmo nivel marca um degrau so; devolucao percorre para baixo', () => {
    expect(papelNaEscada(2, 2, 2)).toBe('origem-destino');
    expect(papelNaEscada(2, 3, 1)).toBe('percorrido');
    expect(papelNaEscada(4, 3, 1)).toBe('fora');
  });
});

describe('Verificacao', () => {
  it('diz sim ou nao alem do desenho da caixa', () => {
    render(
      <>
        <Verificacao marcado>Top 3</Verificacao>
        <Verificacao marcado={false}>Go &amp; See</Verificacao>
      </>,
    );
    expect(screen.getByText('Top 3')).toHaveTextContent('Sim: Top 3');
    expect(screen.getByText('Go & See')).toHaveTextContent('Não: Go & See');
  });
});

function PlantaControlada({ inicial }: { inicial: number | undefined }) {
  const [valor, setValor] = useState(inicial);
  return (
    <>
      <CampoPlanta
        valor={valor}
        nomeResolvido={valor === 2 ? 'PL-02 · Beta' : undefined}
        aoMudar={setValor}
      />
      <output data-testid="valor">{String(valor)}</output>
    </>
  );
}

describe('CampoPlanta', () => {
  it('anda de uma em uma planta pelos botoes e pelas setas, sem descer de 1', async () => {
    render(<PlantaControlada inicial={1} />);
    const anterior = screen.getByRole('button', { name: 'Planta anterior' });
    expect(anterior).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Próxima planta' }));
    expect(screen.getByTestId('valor')).toHaveTextContent('2');
    expect(screen.getByLabelText('Planta')).toHaveAccessibleDescription('PL-02 · Beta');

    await userEvent.type(screen.getByLabelText('Planta'), '{ArrowUp}');
    expect(screen.getByTestId('valor')).toHaveTextContent('3');

    await userEvent.type(screen.getByLabelText('Planta'), '{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(screen.getByTestId('valor')).toHaveTextContent('1');
  });

  it('sem planta escolhida, o passo comeca da planta 1', async () => {
    render(<PlantaControlada inicial={undefined} />);
    expect(screen.getByLabelText('Planta')).toHaveAccessibleDescription('Todas as plantas');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima planta' }));
    expect(screen.getByTestId('valor')).toHaveTextContent('1');
  });
});

describe('Trilho', () => {
  beforeEach(() => {
    document.documentElement.dataset.tema = 'claro';
  });

  it('marca a tela atual e alterna o tema guardando a escolha no documento', async () => {
    render(<Trilho ativa="piaps" />);
    const navegacao = screen.getByRole('navigation', { name: 'Telas' });
    expect(within(navegacao).getByRole('link', { name: /PIAPS/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(navegacao).getByRole('link', { name: /Reuniões/ })).not.toHaveAttribute(
      'aria-current',
    );

    const tema = screen.getByRole('button', { name: 'Tema escuro' });
    expect(tema).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(tema);
    expect(tema).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.tema).toBe('escuro');
  });

  it('assina a marca com o nome do modulo', () => {
    render(<Trilho ativa={undefined} />);
    expect(screen.getByRole('link', { name: 'Cadência · CR Digital, início' })).toHaveAttribute(
      'href',
      '/reunioes',
    );
  });
});
