import { type DadosDoIndicador, type MetaCadastrada } from '@/modules/indicadores/domain';
import { type DadosDaReuniao } from './dados-da-reuniao';

export interface ParticipanteDaReuniao {
  readonly pessoaId: number;
  readonly presente: boolean | null;
  readonly papel: string | null;
  readonly pessoa: {
    readonly nome: string;
    readonly email: string | null;
    readonly cargo: string | null;
  } | null;
}

export interface PilarDaReuniao {
  readonly pilarId: number;
  readonly timerSegundos: number | null;
  readonly observacao: string | null;
  readonly pilar: { readonly descricao: string; readonly ordem: number } | null;
}

export interface MedicaoDaReuniao {
  readonly id: bigint;
  readonly indicadorId: number | null;
  readonly periodo: Date | null;
  readonly real: number | null;
  readonly acumulado: number | null;
  readonly overrideValor: string | null;
  readonly origem: string | null;
  readonly indicador: DadosDoIndicador | null;
  readonly metaCadastrada: MetaCadastrada | null;
}

export interface ComentarioDoPlano {
  readonly texto: string | null;
  readonly criadoEm: Date | null;
}

export interface PlanoDaReuniao {
  readonly id: bigint;
  readonly dono: {
    readonly id: number;
    readonly nome: string;
    readonly cargo: string | null;
  } | null;
  readonly descricao: string | null;
  readonly prazo: Date | null;
  readonly status: string | null;
  readonly semaforo: string | null;
  readonly concluido: boolean | null;
  readonly comentarios: readonly ComentarioDoPlano[];
}

export interface EscalonamentoDoPiap {
  readonly id: bigint;
  readonly nivelOrigem: string | null;
  readonly nivelDestino: string | null;
  readonly campoEscalonadoId: bigint | null;
  readonly motivo: string | null;
}

export interface PiapDaReuniao {
  readonly id: bigint;
  readonly criadoPor: number | null;
  readonly problema: string | null;
  readonly impacto: string | null;
  readonly acaoImediata: string | null;
  readonly top3: boolean | null;
  readonly goAndSee: boolean | null;
  readonly suporteSolicitado: boolean | null;
  readonly status: string | null;
  readonly criadoEm: Date | null;
  readonly escalonamentos: readonly EscalonamentoDoPiap[];
}

export interface ComentarioDaReuniao {
  readonly id: bigint;
  readonly autor: string | null;
  readonly texto: string | null;
  readonly criadoEm: Date | null;
}

export interface DadosDoResumoDaReuniao {
  readonly reuniao: DadosDaReuniao;
  readonly participantes: readonly ParticipanteDaReuniao[];
  readonly pilares: readonly PilarDaReuniao[];
  readonly medicoes: readonly MedicaoDaReuniao[];
  readonly planos: readonly PlanoDaReuniao[];
  readonly piaps: readonly PiapDaReuniao[];
  readonly comentarios: readonly ComentarioDaReuniao[];
}

export interface ResumoDaReuniaoPort {
  buscar(reuniaoId: number): Promise<DadosDoResumoDaReuniao | null>;
}

export const RESUMO_DA_REUNIAO = Symbol('ResumoDaReuniao');
