import { type PrioridadeDoPiap, prioridadeDoPiap } from '@/modules/ocorrencias/domain';
import { formatarDataHora } from '@/shared/domain';
import {
  type AutorDoPiap,
  type ComentarioDoPiap,
  type EscalonamentoDoPiap,
  type PiapComCadeia,
} from './consulta-de-piaps.port';

const ORIGEM_PRESUMIDA = 'N1';
const DESTINO_PRESUMIDO = 'N2';
const AUTOR_DESCONHECIDO = 'N/A';

export interface AutorApresentado {
  id: number;
  nome: string;
  cargo: string | null;
}

export interface EscalonamentoDoPiapApresentado {
  id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  motivo: string;
  criado_em: string;
}

export interface ComentarioApresentado {
  id: number;
  autor: string;
  texto: string | null;
  criado_em: string;
}

export interface PiapApresentado {
  id: number;
  planta_id: number;
  reuniao_id: number;
  criado_por: AutorApresentado | null;
  problema: string;
  impacto: string;
  acao_imediata: string;
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string;
  criado_em: string;
  escalonamentos: EscalonamentoDoPiapApresentado[];
  comentarios: ComentarioApresentado[];
  prioridade: PrioridadeDoPiap;
}

export function apresentarPiap(piap: PiapComCadeia): PiapApresentado {
  return {
    id: Number(piap.id),
    planta_id: piap.plantaId ?? 0,
    reuniao_id: Number(piap.reuniaoId ?? 0),
    criado_por: piap.autor ? apresentarAutor(piap.autor) : null,
    problema: piap.problema ?? '',
    impacto: piap.impacto ?? '',
    acao_imediata: piap.acaoImediata ?? '',
    top3: piap.top3 ?? false,
    go_and_see: piap.goAndSee ?? false,
    suporte_solicitado: piap.suporteSolicitado ?? false,
    status: piap.status ?? '',
    criado_em: formatarDataHora(piap.criadoEm),
    escalonamentos: piap.escalonamentos.map(apresentarEscalonamento),
    comentarios: piap.comentarios.map(apresentarComentario),
    prioridade: prioridadeDoPiap({
      top3: piap.top3 ?? false,
      goAndSee: piap.goAndSee ?? false,
      suporteSolicitado: piap.suporteSolicitado ?? false,
      status: piap.status,
      impacto: piap.impacto,
      destinosEscalonados: piap.escalonamentos.map((escalonamento) => escalonamento.nivelDestino),
    }),
  };
}

function apresentarAutor(autor: AutorDoPiap): AutorApresentado {
  return { id: autor.id, nome: autor.nome, cargo: autor.cargo };
}

function apresentarEscalonamento(
  escalonamento: EscalonamentoDoPiap,
): EscalonamentoDoPiapApresentado {
  return {
    id: Number(escalonamento.id),
    nivel_origem: escalonamento.nivelOrigem ?? ORIGEM_PRESUMIDA,
    nivel_destino: escalonamento.nivelDestino ?? DESTINO_PRESUMIDO,
    campo_escalonado_id:
      escalonamento.campoEscalonadoId === null ? null : Number(escalonamento.campoEscalonadoId),
    motivo: escalonamento.motivo ?? '',
    criado_em: formatarDataHora(escalonamento.criadoEm),
  };
}

function apresentarComentario(comentario: ComentarioDoPiap): ComentarioApresentado {
  return {
    id: Number(comentario.id),
    autor: comentario.nomeDoAutor ?? AUTOR_DESCONHECIDO,
    texto: comentario.texto,
    criado_em: formatarDataHora(comentario.criadoEm),
  };
}
