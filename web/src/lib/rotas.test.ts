import { describe, expect, it } from 'vitest';
import { lerDias, lerInteiroPositivo, lerNivel, lerSimNao, lerStatus, lerTurno } from './filtros';
import { montarQuery } from './query';
import { enderecoDe, lerRota, type Rota } from './rotas';

describe('filtros', () => {
  it('aceita so inteiro positivo como id', () => {
    expect(lerInteiroPositivo(' 12 ')).toBe(12);
    expect(lerInteiroPositivo('0')).toBeUndefined();
    expect(lerInteiroPositivo('-1')).toBeUndefined();
    expect(lerInteiroPositivo('1.5')).toBeUndefined();
    expect(lerInteiroPositivo('1e3')).toBeUndefined();
    expect(lerInteiroPositivo('99999999999999999999')).toBeUndefined();
    expect(lerInteiroPositivo(null)).toBeUndefined();
  });

  it('normaliza nivel e rejeita fora de N1 a N5', () => {
    expect(lerNivel('n3')).toBe('N3');
    expect(lerNivel('N6')).toBeUndefined();
    expect(lerNivel('')).toBeUndefined();
  });

  it('aceita turno por letra ou pelo nome que o legado tambem aceita', () => {
    expect(lerTurno('a')).toBe('A');
    expect(lerTurno('TARDE')).toBe('B');
    expect(lerTurno('noite')).toBe('C');
    expect(lerTurno('madrugada')).toBeUndefined();
  });

  it('status segue a mesma regra de caracteres do legado', () => {
    expect(lerStatus('em_analise')).toBe('EM_ANALISE');
    expect(lerStatus("ABERTO' OR 1=1")).toBeUndefined();
  });

  it('top3 so vale true ou false explicitos', () => {
    expect(lerSimNao('true')).toBe(true);
    expect(lerSimNao('FALSE')).toBe(false);
    expect(lerSimNao('sim')).toBeUndefined();
  });

  it('janela do dashboard fica entre 1 e 30 e cai no padrao fora disso', () => {
    expect(lerDias('1')).toBe(1);
    expect(lerDias('30')).toBe(30);
    expect(lerDias('31')).toBe(10);
    expect(lerDias('0')).toBe(10);
    expect(lerDias(null)).toBe(10);
  });
});

describe('montarQuery', () => {
  it('omite valores vazios e codifica os demais', () => {
    expect(montarQuery({ plantaId: 3, nivel: undefined, turno: '' })).toBe('?plantaId=3');
    expect(montarQuery({ status: 'EM ANALISE', top3: false })).toBe(
      '?status=EM+ANALISE&top3=false',
    );
    expect(montarQuery({})).toBe('');
  });
});

describe('rotas', () => {
  it('le a raiz como lista de reunioes sem filtro', () => {
    expect(lerRota('/', '')).toEqual({
      tela: 'reunioes',
      filtro: { plantaId: undefined, nivel: undefined, turno: undefined },
    });
  });

  it('descarta filtro invalido vindo da URL em vez de mandar para a API', () => {
    expect(lerRota('/reunioes', '?plantaId=abc&nivel=n2&turno=MANHA')).toEqual({
      tela: 'reunioes',
      filtro: { plantaId: undefined, nivel: 'N2', turno: 'A' },
    });
  });

  it('le resumo e dashboard pelos parametros de caminho', () => {
    expect(lerRota('/reunioes/42', '')).toEqual({ tela: 'resumo', reuniaoId: 42 });
    expect(lerRota('/dashboard/7', '?dias=5')).toEqual({ tela: 'dashboard', plantaId: 7, dias: 5 });
    expect(lerRota('/dashboard', '')).toEqual({ tela: 'dashboard', plantaId: 1, dias: 10 });
  });

  it('marca caminho desconhecido ou id invalido como inexistente', () => {
    expect(lerRota('/reunioes/abc', '').tela).toBe('inexistente');
    expect(lerRota('/dashboard/0', '').tela).toBe('inexistente');
    expect(lerRota('/piaps/1', '').tela).toBe('inexistente');
    expect(lerRota('/qualquer', '').tela).toBe('inexistente');
  });

  it.each<Rota>([
    { tela: 'reunioes', filtro: { plantaId: 3, nivel: 'N1', turno: 'C' } },
    { tela: 'resumo', reuniaoId: 10 },
    { tela: 'dashboard', plantaId: 2, dias: 30 },
    { tela: 'piaps', filtro: { status: 'ABERTO', top3: true } },
    { tela: 'escalonamentos', filtro: { nivelOrigem: 'N2', nivelDestino: 'N4' } },
  ])('ida e volta entre rota e endereco preserva $tela', (rota) => {
    const url = new URL(enderecoDe(rota), 'http://local');

    expect(lerRota(url.pathname, url.search)).toEqual(rota);
  });

  it('nao poe a janela padrao na URL', () => {
    expect(enderecoDe({ tela: 'dashboard', plantaId: 1, dias: 10 })).toBe('/dashboard/1');
  });
});
