import {
  classificarMovimento,
  profundidadeDaCadeia,
  type TipoDeMovimento,
} from '@/modules/ocorrencias/domain';
import { formatarDataHora } from '@/shared/domain';
import {
  type EloDaCadeia,
  type EscalonamentoDaTrilha,
  type ResumoDoPiap,
} from './consulta-de-escalonamentos.port';

export interface AnteriorApresentado {
  id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
}

export interface ResumoDoPiapApresentado {
  problema: string | null;
  status: string | null;
  planta_id: number;
}

export interface EscalonamentoApresentado {
  id: number;
  piap_id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  escalonamento_anterior: AnteriorApresentado | null;
  motivo: string;
  criado_em: string;
  piap_resumo: ResumoDoPiapApresentado | null;
  tipo_movimento: TipoDeMovimento;
  profundidade_cadeia: number;
}

export function apresentarEscalonamentos(
  escalonamentos: readonly EscalonamentoDaTrilha[],
  anteriores: readonly EloDaCadeia[],
): EscalonamentoApresentado[] {
  const eloPorId = new Map(anteriores.map((elo) => [elo.id, elo]));
  const anteriorDe = new Map(
    anteriores.map((elo) => [Number(elo.id), numeroOuNulo(elo.campoEscalonadoId)]),
  );

  return escalonamentos.map((escalonamento) => {
    const anterior =
      escalonamento.campoEscalonadoId === null
        ? undefined
        : eloPorId.get(escalonamento.campoEscalonadoId);

    return {
      id: Number(escalonamento.id),
      piap_id: Number(escalonamento.piapId ?? 0),
      nivel_origem: escalonamento.nivelOrigem ?? '',
      nivel_destino: escalonamento.nivelDestino ?? '',
      campo_escalonado_id: numeroOuNulo(escalonamento.campoEscalonadoId),
      escalonamento_anterior: anterior ? apresentarAnterior(anterior) : null,
      motivo: escalonamento.motivo ?? '',
      criado_em: formatarDataHora(escalonamento.criadoEm),
      piap_resumo: escalonamento.piap ? apresentarResumo(escalonamento.piap) : null,
      tipo_movimento: classificarMovimento(escalonamento.nivelOrigem, escalonamento.nivelDestino),
      profundidade_cadeia: profundidadeDaCadeia(
        numeroOuNulo(escalonamento.campoEscalonadoId),
        anteriorDe,
      ),
    };
  });
}

function apresentarAnterior(elo: EloDaCadeia): AnteriorApresentado {
  return { id: Number(elo.id), nivel_origem: elo.nivelOrigem, nivel_destino: elo.nivelDestino };
}

function apresentarResumo(piap: ResumoDoPiap): ResumoDoPiapApresentado {
  return { problema: piap.problema, status: piap.status, planta_id: piap.plantaId ?? 0 };
}

function numeroOuNulo(id: bigint | null): number | null {
  return id === null ? null : Number(id);
}
