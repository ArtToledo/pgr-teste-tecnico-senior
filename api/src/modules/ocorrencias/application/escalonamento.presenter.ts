import { type TipoDeMovimento } from '@/modules/ocorrencias/domain';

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
