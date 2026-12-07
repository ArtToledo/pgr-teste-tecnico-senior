export const NIVEIS = ['N1', 'N2', 'N3', 'N4', 'N5'] as const;
export type Nivel = (typeof NIVEIS)[number];

export const TURNOS = ['A', 'B', 'C'] as const;
export type Turno = (typeof TURNOS)[number];

export type Semaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';

export type StatusTempo = 'NO_PRAZO' | 'ACIMA_DO_PREVISTO' | 'ESTOURO_CRITICO' | 'MUITO_CURTA';

export type NivelAlerta = 'NORMAL' | 'MODERADO' | 'ALTO';

export type SaudeOperacional =
  'ESTAVEL_N1' | 'OBSERVACAO_N2' | 'ATENCAO_REVISAR_N3' | 'CRITICO_ESCALONAR_N4';

export type PrioridadePiap = 'P0_IMEDIATA' | 'P1_ALTA' | 'P2_MEDIA' | 'P3_ROTINA';

export type TipoMovimento =
  | 'ESCALONAMENTO_DIRETO'
  | 'ESCALONAMENTO_ACELERADO'
  | 'ESCALONAMENTO_EMERGENCIAL'
  | 'REABERTURA_MESMO_NIVEL'
  | 'DEVOLUCAO_NIVEL_INFERIOR'
  | 'INDEFINIDO';

export type Tendencia = 'MELHORA' | 'QUEDA' | 'ESTAVEL';

export interface Medicao {
  tempo_ms: number;
  consultas_sql: number;
}

export interface PaginaLista<T> extends Medicao {
  total: number;
  itens: T[];
  proximo_cursor?: number | null;
}

export interface CorpoErro {
  erro: string;
  [detalhe: string]: unknown;
}

export interface ReuniaoListada {
  id: number;
  planta_id: number;
  planta_nome: string | null;
  nivel: string;
  data_reuniao: string;
  dia_semana: string;
  inicio: string;
  fim: string;
  status: string;
  campo_timer_segundos: number;
  resumo_texto: string;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
  status_tempo?: StatusTempo;
  total_lideres_presentes?: number;
  total_top3?: number;
  total_planos_vermelhos?: number;
  nivel_alerta?: NivelAlerta;
}

export type PaginaReunioes = PaginaLista<ReuniaoListada>;

export interface KpiMedido {
  medicao_id: number;
  indicador_id: number;
  nome: string;
  unidade: string;
  real: number;
  acumulado: number;
  override_valor: number | null;
  valor_efetivo: number;
  meta: number;
  tipo_periodo: string;
  origem: string;
  semaforo: Semaforo;
}

export interface Snapshot {
  id: number;
  planta_id: number;
  periodo: string;
  delay: number;
  speed_loss: number;
  waste: number;
  oee: number;
  tendencia: string;
  recalculado: boolean;
  kpis: KpiMedido[];
}

export interface Dashboard extends Medicao {
  planta: { id: number; nome: string; codigo: string };
  snapshots: Snapshot[];
  saude_operacional?: SaudeOperacional;
}

export interface PessoaResumida {
  id: number;
  nome: string | null;
  cargo: string | null;
}

export interface Comentario {
  id: number;
  autor: string;
  texto: string | null;
  criado_em: string;
}

export interface EscalonamentoDoPiap {
  id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  motivo: string;
  criado_em?: string;
}

export interface Piap {
  id: number;
  planta_id: number;
  reuniao_id: number;
  criado_por: PessoaResumida | null;
  problema: string;
  impacto: string;
  acao_imediata: string;
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string;
  criado_em: string;
  escalonamentos: EscalonamentoDoPiap[];
  comentarios: Comentario[];
  prioridade?: PrioridadePiap;
}

export type PaginaPiaps = PaginaLista<Piap>;

export interface Escalonamento {
  id: number;
  piap_id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  escalonamento_anterior: {
    id: number;
    nivel_origem: string | null;
    nivel_destino: string | null;
  } | null;
  motivo: string;
  criado_em: string;
  piap_resumo: { problema: string | null; status: string | null; planta_id: number } | null;
  tipo_movimento?: TipoMovimento;
  profundidade_cadeia?: number;
}

export type PaginaEscalonamentos = PaginaLista<Escalonamento>;

export interface Participante {
  pessoa_id: number;
  nome: string;
  email: string | null;
  cargo: string | null;
  presente: boolean;
  papel: string;
}

export interface PilarCronometrado {
  pilar_id: number;
  descricao: string;
  ordem: number;
  timer_segundos: number;
  observacao: string;
}

export interface IndicadorDaReuniao {
  id: number;
  indicador_id: number;
  nome: string;
  unidade: string;
  periodo: string;
  real: number;
  acumulado: number;
  override_valor: number | null;
  valor_efetivo: number;
  origem: string;
  semaforo: Semaforo;
  meta?: number;
  tipo_periodo?: string;
}

export interface PlanoDeAcao {
  id: number;
  dono: PessoaResumida | null;
  descricao: string;
  prazo: string;
  status: string;
  semaforo: string;
  concluido: boolean;
  comentarios: { texto: string | null; criado_em: string }[];
}

export interface PiapDaReuniao {
  id: number;
  criado_por_id: number;
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string | null;
  criado_em: string;
  escalonamentos: EscalonamentoDoPiap[];
}

export interface ResumoReuniao extends Medicao {
  reuniao: {
    id: number;
    planta_id: number;
    planta: { nome: string | null; codigo: string | null } | null;
    nivel: string;
    data_reuniao: string;
    dia_semana: string;
    inicio: string;
    fim: string;
    status: string;
    campo_timer_segundos: number;
    resumo_texto: string;
  };
  tempo_total_pilares_segundos: number;
  participantes: Participante[];
  pilares: PilarCronometrado[];
  indicadores: IndicadorDaReuniao[];
  planos_acao: PlanoDeAcao[];
  piaps: PiapDaReuniao[];
  comentarios: Comentario[];
  presentes?: number;
  ausentes?: number;
  pilar_mais_demorado?: string;
}

export interface FiltroReunioes {
  plantaId?: number;
  nivel?: Nivel;
  turno?: Turno;
}

export interface FiltroPiaps {
  status?: string;
  top3?: boolean;
}

export interface FiltroEscalonamentos {
  nivelOrigem?: Nivel;
  nivelDestino?: Nivel;
}
