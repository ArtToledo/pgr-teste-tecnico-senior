import type { FiltroEscalonamentos, FiltroPiaps, FiltroReunioes } from '../api/contrato';
import { lerInteiroPositivo, lerJanela, lerSimNao } from './filtros';
import {
  OPCOES_DE_NIVEL,
  OPCOES_DE_STATUS_DO_PIAP,
  OPCOES_DE_TURNO,
  lerOpcao,
} from './opcoes-de-filtro';
import { montarQuery } from './query';

export const PLANTA_PADRAO = 1;

export type Rota =
  | { tela: 'reunioes'; filtro: FiltroReunioes }
  | { tela: 'resumo'; reuniaoId: number }
  | { tela: 'dashboard'; plantaId: number; dias: number | undefined }
  | { tela: 'piaps'; filtro: FiltroPiaps }
  | { tela: 'escalonamentos'; filtro: FiltroEscalonamentos }
  | { tela: 'inexistente'; caminho: string };

export type Tela = Exclude<Rota['tela'], 'inexistente' | 'resumo'>;

export function lerRota(caminho: string, busca: string): Rota {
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
    };
  }

  if (primeira === 'reunioes') {
    const reuniaoId = lerInteiroPositivo(segunda);

    return reuniaoId === undefined
      ? { tela: 'inexistente', caminho }
      : { tela: 'resumo', reuniaoId };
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
    };
  }

  if (primeira === 'escalonamentos') {
    return {
      tela: 'escalonamentos',
      filtro: {
        nivelOrigem: lerOpcao(query.get('nivelOrigem'), OPCOES_DE_NIVEL),
        nivelDestino: lerOpcao(query.get('nivelDestino'), OPCOES_DE_NIVEL),
      },
    };
  }

  return { tela: 'inexistente', caminho };
}

export function enderecoDe(rota: Rota): string {
  switch (rota.tela) {
    case 'reunioes':
      return `/reunioes${montarQuery({ ...rota.filtro })}`;
    case 'resumo':
      return `/reunioes/${rota.reuniaoId}`;
    case 'dashboard':
      return `/dashboard/${rota.plantaId}${montarQuery({ dias: rota.dias })}`;
    case 'piaps':
      return `/piaps${montarQuery({ ...rota.filtro })}`;
    case 'escalonamentos':
      return `/escalonamentos${montarQuery({ ...rota.filtro })}`;
    case 'inexistente':
      return rota.caminho;
  }
}

export function telaAtiva(rota: Rota): Tela | undefined {
  if (rota.tela === 'resumo') return 'reunioes';
  if (rota.tela === 'inexistente') return undefined;

  return rota.tela;
}
