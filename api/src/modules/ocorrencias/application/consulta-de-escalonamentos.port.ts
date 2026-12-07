import { type CodigoDoNivel } from '@/modules/reunioes/domain';

export interface FiltroDeEscalonamentos {
  readonly nivelOrigem?: CodigoDoNivel;
  readonly nivelDestino?: CodigoDoNivel;
  readonly cursor: number | null;
  readonly quantidade: number;
}

export interface ResumoDoPiap {
  readonly problema: string | null;
  readonly status: string | null;
  readonly plantaId: number | null;
}

export interface EscalonamentoDaTrilha {
  readonly id: bigint;
  readonly piapId: bigint | null;
  readonly nivelOrigem: string | null;
  readonly nivelDestino: string | null;
  readonly campoEscalonadoId: bigint | null;
  readonly motivo: string | null;
  readonly criadoEm: Date | null;
  readonly piap: ResumoDoPiap | null;
}

export interface EloDaCadeia {
  readonly id: bigint;
  readonly nivelOrigem: string | null;
  readonly nivelDestino: string | null;
  readonly campoEscalonadoId: bigint | null;
}

export interface TrilhaDeEscalonamentos {
  readonly escalonamentos: readonly EscalonamentoDaTrilha[];
  readonly anteriores: readonly EloDaCadeia[];
}

export interface ConsultaDeEscalonamentosPort {
  listar(filtro: FiltroDeEscalonamentos): Promise<TrilhaDeEscalonamentos>;
}

export const CONSULTA_DE_ESCALONAMENTOS = Symbol('ConsultaDeEscalonamentos');
