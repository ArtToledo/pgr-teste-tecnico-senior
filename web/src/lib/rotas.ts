import type { FiltroEscalonamentos, FiltroPiaps, FiltroReunioes } from '../api/contrato';
import { lerInteiroPositivo, lerJanela, lerSimNao } from './filtros';
import {
  OPCOES_DE_NIVEL,
  OPCOES_DE_STATUS_DO_PIAP,
  OPCOES_DE_TURNO,
  lerOpcao,
} from './opcoes-de-filtro';
import {
  estadoDaPaginacao,
  lerPaginacao,
  parametrosDaPaginacao,
  type Paginacao,
} from './paginacao';
import { montarQuery } from './query';

export const PLANTA_PADRAO = 1;

export interface ListaDeReunioes {
  filtro: FiltroReunioes;
  paginacao: Paginacao;
}

export type Rota =
  | ({ tela: 'reunioes' } & ListaDeReunioes)
  | { tela: 'resumo'; reuniaoId: number; origem?: ListaDeReunioes | undefined }
  | { tela: 'dashboard'; plantaId: number; dias: number | undefined }
  | { tela: 'piaps'; filtro: FiltroPiaps; paginacao: Paginacao }
  | { tela: 'escalonamentos'; filtro: FiltroEscalonamentos; paginacao: Paginacao }
  | { tela: 'inexistente'; caminho: string };

export type Tela = Exclude<Rota['tela'], 'inexistente' | 'resumo'>;

export function lerRota(caminho: string, busca: string, estado: unknown = null): Rota {
  const partes = caminho.split('/').filter((parte) => parte !== '');
  const query = new URLSearchParams(busca);
  const [primeira, segunda, ...resto] = partes;

  if (resto.length > 0) return { tela: 'inexistente', caminho };

  if (primeira === undefined || (primeira === 'reunioes' && segunda === undefined)) {
    return {
      tela: 'reunioes',
      filtro: {
        plantaId: lerInteiroPositivo(query.get('plantaId')),
        nivel: lerOpcao(query.get('nivel'), OPCOES_DE_NIVEL),
        turno: lerOpcao(query.get('turno'), OPCOES_DE_TURNO),
      },
      paginacao: lerPaginacao(query, estado),
    };
  }

  if (primeira === 'reunioes') {
    const reuniaoId = lerInteiroPositivo(segunda);

    return reuniaoId === undefined
      ? { tela: 'inexistente', caminho }
      : { tela: 'resumo', reuniaoId, origem: lerOrigem(estado) };
  }

  if (primeira === 'dashboard') {
    const plantaId = segunda === undefined ? PLANTA_PADRAO : lerInteiroPositivo(segunda);
    if (plantaId === undefined) return { tela: 'inexistente', caminho };

    return { tela: 'dashboard', plantaId, dias: lerJanela(query.get('dias')) };
  }

  if (segunda !== undefined) return { tela: 'inexistente', caminho };

  if (primeira === 'piaps') {
    return {
      tela: 'piaps',
      filtro: {
        status: lerOpcao(query.get('status'), OPCOES_DE_STATUS_DO_PIAP),
        top3: lerSimNao(query.get('top3')),
      },
      paginacao: lerPaginacao(query, estado),
    };
  }

  if (primeira === 'escalonamentos') {
    return {
      tela: 'escalonamentos',
      filtro: {
        nivelOrigem: lerOpcao(query.get('nivelOrigem'), OPCOES_DE_NIVEL),
        nivelDestino: lerOpcao(query.get('nivelDestino'), OPCOES_DE_NIVEL),
      },
      paginacao: lerPaginacao(query, estado),
    };
  }

  return { tela: 'inexistente', caminho };
}

function lerOrigem(estado: unknown): ListaDeReunioes | undefined {
  if (typeof estado !== 'object' || estado === null) return undefined;

  const { origem } = estado as Record<string, unknown>;
  if (typeof origem !== 'object' || origem === null) return undefined;

  const { endereco, estado: estadoDaOrigem } = origem as Record<string, unknown>;
  if (typeof endereco !== 'string' || !endereco.startsWith('/')) return undefined;

  const url = new URL(endereco, 'http://origem');
  const rota = lerRota(url.pathname, url.search, estadoDaOrigem);

  return rota.tela === 'reunioes' ? { filtro: rota.filtro, paginacao: rota.paginacao } : undefined;
}

export function enderecoDe(rota: Rota): string {
  switch (rota.tela) {
    case 'reunioes':
      return `/reunioes${montarQuery({ ...rota.filtro, ...parametrosDaPaginacao(rota.paginacao) })}`;
    case 'resumo':
      return `/reunioes/${rota.reuniaoId}`;
    case 'dashboard':
      return `/dashboard/${rota.plantaId}${montarQuery({ dias: rota.dias })}`;
    case 'piaps':
      return `/piaps${montarQuery({ ...rota.filtro, ...parametrosDaPaginacao(rota.paginacao) })}`;
    case 'escalonamentos':
      return `/escalonamentos${montarQuery({ ...rota.filtro, ...parametrosDaPaginacao(rota.paginacao) })}`;
    case 'inexistente':
      return rota.caminho;
  }
}

export function estadoDe(rota: Rota): unknown {
  if (rota.tela === 'resumo') {
    if (rota.origem === undefined) return null;
    const lista: Rota = { tela: 'reunioes', ...rota.origem };

    return { origem: { endereco: enderecoDe(lista), estado: estadoDe(lista) } };
  }

  return rota.tela === 'reunioes' || rota.tela === 'piaps' || rota.tela === 'escalonamentos'
    ? estadoDaPaginacao(rota.paginacao)
    : null;
}

export function telaAtiva(rota: Rota): Tela | undefined {
  if (rota.tela === 'resumo') return 'reunioes';
  if (rota.tela === 'inexistente') return undefined;

  return rota.tela;
}
