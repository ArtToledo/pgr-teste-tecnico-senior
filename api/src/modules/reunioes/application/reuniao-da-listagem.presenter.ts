import {
  classificarStatusDeTempo,
  ehLiderPresente,
  type NivelDeAlerta,
  nivelDeAlerta,
  planoEmAberto,
  planoVermelho,
  type StatusDeTempo,
} from '@/modules/reunioes/domain';
import { formatarData, formatarDataHora } from '@/shared/domain';
import { somarQuantidades } from './contagem-agrupada';
import { type ReuniaoDaListagem } from './listagem-de-reunioes.port';

const STATUS_SEM_REGISTRO = 'ABERTA';

export interface ItemDaListagemDeReunioes {
  readonly id: number;
  readonly planta_id: number;
  readonly planta_nome: string;
  readonly nivel: string;
  readonly data_reuniao: string;
  readonly dia_semana: string;
  readonly inicio: string;
  readonly fim: string;
  readonly status: string;
  readonly campo_timer_segundos: number;
  readonly resumo_texto: string;
  readonly total_participantes: number;
  readonly total_presentes: number;
  readonly total_piaps: number;
  readonly total_planos_abertos: number;
  readonly status_tempo: StatusDeTempo;
  readonly total_lideres_presentes: number;
  readonly total_top3: number;
  readonly total_planos_vermelhos: number;
  readonly nivel_alerta: NivelDeAlerta;
}

export function apresentarReuniaoDaListagem(reuniao: ReuniaoDaListagem): ItemDaListagemDeReunioes {
  const plantaId = reuniao.plantaId ?? 0;
  const totalPiaps = somarQuantidades(reuniao.piaps);
  const totalTop3 = somarQuantidades(reuniao.piaps, (piap) => piap.top3 === true);
  const totalPlanosAbertos = somarQuantidades(reuniao.planos, planoEmAberto);
  const totalPlanosVermelhos = somarQuantidades(reuniao.planos, planoVermelho);

  return {
    id: Number(reuniao.id),
    planta_id: plantaId,
    planta_nome: reuniao.planta
      ? `${reuniao.planta.nome} (${reuniao.planta.codigo})`
      : `Unidade #${plantaId}`,
    nivel: reuniao.nivel,
    data_reuniao: formatarData(reuniao.dataReuniao),
    dia_semana: reuniao.diaSemana ?? '',
    inicio: formatarDataHora(reuniao.inicio),
    fim: formatarDataHora(reuniao.fim),
    status: reuniao.status ?? STATUS_SEM_REGISTRO,
    campo_timer_segundos: reuniao.campoTimerSegundos ?? 0,
    resumo_texto: reuniao.resumoTexto ?? '',
    total_participantes: somarQuantidades(reuniao.presencas),
    total_presentes: somarQuantidades(reuniao.presencas, (presenca) => presenca.presente === true),
    total_piaps: totalPiaps,
    total_planos_abertos: totalPlanosAbertos,
    status_tempo: classificarStatusDeTempo(reuniao.campoTimerSegundos, reuniao.nivel),
    total_lideres_presentes: somarQuantidades(reuniao.presencas, ehLiderPresente),
    total_top3: totalTop3,
    total_planos_vermelhos: totalPlanosVermelhos,
    nivel_alerta: nivelDeAlerta({
      totalPiaps,
      totalTop3,
      totalPlanosAbertos,
      totalPlanosVermelhos,
    }),
  };
}
