import type { FiltroEscalonamentos, FiltroPiaps, FiltroReunioes } from '../api/contrato';
import {
  DIAS_PADRAO,
  lerDias,
  lerInteiroPositivo,
  lerNivel,
  lerSimNao,
  lerStatus,
  lerTurno,
} from './filtros';
import { montarQuery } from './query';

export const PLANTA_PADRAO = 1;

export type Rota =
  | { tela: 'reunioes'; filtro: FiltroReunioes }
  | { tela: 'resumo'; reuniaoId: number }
  | { tela: 'dashboard'; plantaId: number; dias: number }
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
        nivel: lerNivel(query.get('nivel')),
        turno: lerTurno(query.get('turno')),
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

    return { tela: 'dashboard', plantaId, dias: lerDias(query.get('dias')) };
  }

  if (segunda !== undefined) return { tela: 'inexistente', caminho };

  if (primeira === 'piaps') {
    return {
      tela: 'piaps',
      filtro: { status: lerStatus(query.get('status')), top3: lerSimNao(query.get('top3')) },
    };
  }

  if (primeira === 'escalonamentos') {
    return {
      tela: 'escalonamentos',
      filtro: {
        nivelOrigem: lerNivel(query.get('nivelOrigem')),
        nivelDestino: lerNivel(query.get('nivelDestino')),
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
      return `/dashboard/${rota.plantaId}${montarQuery({
        dias: rota.dias === DIAS_PADRAO ? undefined : rota.dias,
      })}`;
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
