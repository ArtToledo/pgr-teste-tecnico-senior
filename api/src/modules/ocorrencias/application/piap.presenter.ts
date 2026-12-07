import { type PrioridadeDoPiap } from '@/modules/ocorrencias/domain';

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
