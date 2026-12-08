import { describe, expect, it } from 'vitest';
import { lerInteiroPositivo, lerJanela, lerSimNao } from './filtros';
import {
  OPCOES_DE_NIVEL,
  OPCOES_DE_STATUS_DO_PIAP,
  OPCOES_DE_TURNO,
  lerOpcao,
} from './opcoes-de-filtro';
import { montarQuery } from './query';
import { enderecoDe, estadoDe, lerRota, type Rota } from './rotas';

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

  it('filtro da URL so vale se for uma das opcoes que a tela oferece', () => {
    expect(lerOpcao('n3', OPCOES_DE_NIVEL)).toBe('N3');
    expect(lerOpcao('N6', OPCOES_DE_NIVEL)).toBeUndefined();
    expect(lerOpcao('b', OPCOES_DE_TURNO)).toBe('B');
    expect(lerOpcao('TARDE', OPCOES_DE_TURNO)).toBeUndefined();
    expect(lerOpcao('em_analise', OPCOES_DE_STATUS_DO_PIAP)).toBe('EM_ANALISE');
    expect(lerOpcao("ABERTO' OR 1=1", OPCOES_DE_STATUS_DO_PIAP)).toBeUndefined();
    expect(lerOpcao('', OPCOES_DE_NIVEL)).toBeUndefined();
  });

  it('top3 so vale true ou false explicitos', () => {
    expect(lerSimNao('true')).toBe(true);
    expect(lerSimNao('FALSE')).toBe(false);
    expect(lerSimNao('sim')).toBeUndefined();
  });

  it('janela fora das opcoes fica ausente, e a API aplica o padrao dela', () => {
    expect(lerJanela('1')).toBe(1);
    expect(lerJanela('30')).toBe(30);
    expect(lerJanela('31')).toBeUndefined();
    expect(lerJanela('7')).toBeUndefined();
    expect(lerJanela(null)).toBeUndefined();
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
      paginacao: {},
    });
  });

  it('descarta filtro invalido vindo da URL em vez de mandar para a API', () => {
    expect(lerRota('/reunioes', '?plantaId=abc&nivel=n2&turno=a')).toEqual({
      tela: 'reunioes',
      filtro: { plantaId: undefined, nivel: 'N2', turno: 'A' },
      paginacao: {},
    });
  });

  it('le resumo e dashboard pelos parametros de caminho', () => {
    expect(lerRota('/reunioes/42', '')).toEqual({ tela: 'resumo', reuniaoId: 42 });
    expect(lerRota('/dashboard/7', '?dias=5')).toEqual({ tela: 'dashboard', plantaId: 7, dias: 5 });
    expect(lerRota('/dashboard', '')).toEqual({
      tela: 'dashboard',
      plantaId: 1,
      dias: undefined,
    });
  });

  it('marca caminho desconhecido ou id invalido como inexistente', () => {
    expect(lerRota('/reunioes/abc', '').tela).toBe('inexistente');
    expect(lerRota('/dashboard/0', '').tela).toBe('inexistente');
    expect(lerRota('/piaps/1', '').tela).toBe('inexistente');
    expect(lerRota('/qualquer', '').tela).toBe('inexistente');
  });

  it.each<Rota>([
    { tela: 'reunioes', filtro: { plantaId: 3, nivel: 'N1', turno: 'C' }, paginacao: {} },
    {
      tela: 'reunioes',
      filtro: { nivel: 'N2' },
      paginacao: { limite: 25, pagina: { numero: 3, cursor: 50, anteriores: [25], tamanho: 25 } },
    },
    { tela: 'resumo', reuniaoId: 10 },
    { tela: 'dashboard', plantaId: 2, dias: 30 },
    {
      tela: 'piaps',
      filtro: { status: 'ABERTO', top3: true },
      paginacao: { pagina: { numero: 2, cursor: 12, anteriores: [], tamanho: 12 } },
    },
    {
      tela: 'escalonamentos',
      filtro: { nivelOrigem: 'N2', nivelDestino: 'N4' },
      paginacao: { limite: 10 },
    },
  ])('ida e volta entre rota, endereco e historico preserva $tela', (rota) => {
    const url = new URL(enderecoDe(rota), 'http://local');

    expect(lerRota(url.pathname, url.search, estadoDe(rota))).toEqual(rota);
  });

  it('sem janela escolhida, a URL nao leva dias e a API decide o padrao', () => {
    expect(enderecoDe({ tela: 'dashboard', plantaId: 1, dias: undefined })).toBe('/dashboard/1');
  });
});

describe('pagina na URL', () => {
  it('a pagina vem depois dos filtros, e mudar filtro sem pagina volta ao inicio', () => {
    expect(
      enderecoDe({
        tela: 'reunioes',
        filtro: { plantaId: 2 },
        paginacao: { limite: 25, pagina: { numero: 2, cursor: 25, anteriores: [], tamanho: 25 } },
      }),
    ).toBe('/reunioes?plantaId=2&limite=25&pagina=2&cursor=25');
    expect(
      enderecoDe({ tela: 'reunioes', filtro: { plantaId: 3 }, paginacao: { limite: 25 } }),
    ).toBe('/reunioes?plantaId=3&limite=25');
  });

  it('telas sem lista nao guardam nada no historico', () => {
    expect(estadoDe({ tela: 'resumo', reuniaoId: 1 })).toBeNull();
  });
});
