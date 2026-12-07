import { type CorDoSemaforo } from '@/modules/indicadores/domain';
import { type Medicao } from '@/shared/application';
import { type DadosDoResumoDaReuniao } from './resumo-da-reuniao.port';

export interface ResumoDaReuniaoApresentado {
  readonly tempo_ms: number;
  readonly consultas_sql: number;
  readonly reuniao: {
    readonly id: number;
    readonly planta_id: number;
    readonly planta: { readonly nome: string; readonly codigo: string } | null;
    readonly nivel: string;
    readonly data_reuniao: string;
    readonly dia_semana: string;
    readonly inicio: string;
    readonly fim: string;
    readonly status: string;
    readonly campo_timer_segundos: number;
    readonly resumo_texto: string;
  };
  readonly tempo_total_pilares_segundos: number;
  readonly participantes: readonly {
    readonly pessoa_id: number;
    readonly nome: string;
    readonly email: string | null;
    readonly cargo: string | null;
    readonly presente: boolean;
    readonly papel: string;
  }[];
  readonly pilares: readonly {
    readonly pilar_id: number;
    readonly descricao: string;
    readonly ordem: number;
    readonly timer_segundos: number;
    readonly observacao: string;
  }[];
  readonly indicadores: readonly {
    readonly id: number;
    readonly indicador_id: number;
    readonly nome: string;
    readonly unidade: string;
    readonly periodo: string;
    readonly real: number;
    readonly acumulado: number;
    readonly override_valor: number | null;
    readonly valor_efetivo: number;
    readonly origem: string;
    readonly semaforo: CorDoSemaforo;
    readonly meta: number;
    readonly tipo_periodo: string;
  }[];
  readonly planos_acao: readonly {
    readonly id: number;
    readonly dono: {
      readonly id: number;
      readonly nome: string;
      readonly cargo: string | null;
    } | null;
    readonly descricao: string;
    readonly prazo: string;
    readonly status: string;
    readonly semaforo: string;
    readonly concluido: boolean;
    readonly comentarios: readonly { readonly texto: string | null; readonly criado_em: string }[];
  }[];
  readonly piaps: readonly {
    readonly id: number;
    readonly criado_por_id: number;
    readonly problema: string | null;
    readonly impacto: string | null;
    readonly acao_imediata: string | null;
    readonly top3: boolean;
    readonly go_and_see: boolean;
    readonly suporte_solicitado: boolean;
    readonly status: string | null;
    readonly criado_em: string;
    readonly escalonamentos: readonly {
      readonly id: number;
      readonly nivel_origem: string;
      readonly nivel_destino: string;
      readonly campo_escalonado_id: number | null;
      readonly motivo: string;
    }[];
  }[];
  readonly comentarios: readonly {
    readonly id: number;
    readonly autor: string;
    readonly texto: string | null;
    readonly criado_em: string;
  }[];
  readonly presentes: number;
  readonly ausentes: number;
  readonly pilar_mais_demorado: string;
}

export function apresentarResumoDaReuniao(
  _dados: DadosDoResumoDaReuniao,
  _medicao: Medicao,
): ResumoDaReuniaoApresentado {
  throw new Error('nao implementado');
}
