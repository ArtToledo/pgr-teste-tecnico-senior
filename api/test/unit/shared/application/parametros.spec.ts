import {
  ErroDeParametroInvalido,
  lerIdentificador,
  lerIdentificadorOpcional,
  lerInteiroTolerante,
  lerTextoInformado,
} from '@/shared/application';

const plantaIdInvalido = (valorRecebido: string) =>
  new ErroDeParametroInvalido('plantaId inválido', { valor_recebido: valorRecebido });

describe('lerTextoInformado', () => {
  it.each([undefined, null, '', '   '])('trata %p como nao informado', (valor) => {
    expect(lerTextoInformado(valor)).toBeUndefined();
  });

  it('preserva o texto original, sem aparar, para ecoar no erro', () => {
    expect(lerTextoInformado(' N1 ')).toBe(' N1 ');
  });

  it('junta parametro repetido com virgula, como a query string do legado', () => {
    expect(lerTextoInformado(['N1', 'N2'])).toBe('N1,N2');
  });
});

describe('lerIdentificadorOpcional', () => {
  it('devolve undefined quando o parametro nao veio', () => {
    expect(lerIdentificadorOpcional(undefined, plantaIdInvalido)).toBeUndefined();
  });

  it('apara espacos e converte para numero', () => {
    expect(lerIdentificadorOpcional(' 12 ', plantaIdInvalido)).toBe(12);
  });

  it('aceita zero, que e so digito', () => {
    expect(lerIdentificadorOpcional('0', plantaIdInvalido)).toBe(0);
  });

  it.each(['abc', '-1', '1.5', '1,2', '+3'])(
    'recusa %p com o erro do parametro e o valor recebido',
    (valor) => {
      expect(() => lerIdentificadorOpcional(valor, plantaIdInvalido)).toThrow(
        expect.objectContaining({
          httpStatus: 400,
          message: 'plantaId inválido',
          detalhes: { valor_recebido: valor },
        }) as Error,
      );
    },
  );

  it('recusa numero acima do maior inteiro seguro', () => {
    expect(() => lerIdentificadorOpcional('9007199254740992', plantaIdInvalido)).toThrow(
      ErroDeParametroInvalido,
    );
  });
});

describe('lerIdentificador', () => {
  it('exige o parametro', () => {
    expect(() => lerIdentificador('  ', plantaIdInvalido)).toThrow(ErroDeParametroInvalido);
  });

  it('converte o identificador informado', () => {
    expect(lerIdentificador('42', plantaIdInvalido)).toBe(42);
  });
});

describe('lerInteiroTolerante', () => {
  it.each([
    ['7', 7],
    [' 30 ', 30],
    ['+5', 5],
    ['-3', -3],
  ])('le %p como %p', (valor, esperado) => {
    expect(lerInteiroTolerante(valor)).toBe(esperado);
  });

  it.each([undefined, '', 'sete', '1.5'])('ignora %p sem lancar erro', (valor) => {
    expect(lerInteiroTolerante(valor)).toBeUndefined();
  });
});
