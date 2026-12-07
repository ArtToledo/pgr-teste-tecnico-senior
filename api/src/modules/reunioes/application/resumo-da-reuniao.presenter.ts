import {
  type CorDoSemaforo,
  Indicador,
  MedicaoDeIndicador,
  resolverMetaDoPeriodo,
} from '@/modules/indicadores/domain';
import { pilarMaisDemorado, resumirPresenca } from '@/modules/reunioes/domain';
import { type Medicao } from '@/shared/application';
import { formatarData, formatarDataHora } from '@/shared/domain';
import { type DadosDaReuniao } from './dados-da-reuniao';
import {
  type ComentarioDaReuniao,
  type DadosDoResumoDaReuniao,
  type EscalonamentoDoPiap,
  type MedicaoDaReuniao,
  type ParticipanteDaReuniao,
  type PiapDaReuniao,
  type PilarDaReuniao,
  type PlanoDaReuniao,
} from './resumo-da-reuniao.port';

const PESSOA_SEM_CADASTRO = 'Desconhecido';
const PAPEL_SEM_REGISTRO = 'PARTICIPANTE';
const PILAR_SEM_CADASTRO = 'Pilar';
const INDICADOR_SEM_CADASTRO = 'KPI';
const UNIDADE_SEM_CADASTRO = '%';
const SEMAFORO_SEM_INDICADOR: CorDoSemaforo = 'VERDE';
const ORIGEM_SEM_REGISTRO = 'SISTEMA';
const AUTOR_SEM_CADASTRO = 'N/A';

export interface ReuniaoDoResumo {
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
}

export interface ParticipanteDoResumo {
  readonly pessoa_id: number;
  readonly nome: string;
  readonly email: string | null;
  readonly cargo: string | null;
  readonly presente: boolean;
  readonly papel: string;
}

export interface PilarDoResumo {
  readonly pilar_id: number;
  readonly descricao: string;
  readonly ordem: number;
  readonly timer_segundos: number;
  readonly observacao: string;
}

export interface IndicadorDoResumo {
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
}

export interface PlanoDoResumo {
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
}

export interface EscalonamentoDoResumo {
  readonly id: number;
  readonly nivel_origem: string;
  readonly nivel_destino: string;
  readonly campo_escalonado_id: number | null;
  readonly motivo: string;
}

export interface PiapDoResumo {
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
  readonly escalonamentos: readonly EscalonamentoDoResumo[];
}

export interface ComentarioDoResumo {
  readonly id: number;
  readonly autor: string;
  readonly texto: string | null;
  readonly criado_em: string;
}

export interface ResumoDaReuniaoApresentado {
  readonly tempo_ms: number;
  readonly consultas_sql: number;
  readonly reuniao: ReuniaoDoResumo;
  readonly tempo_total_pilares_segundos: number;
  readonly participantes: readonly ParticipanteDoResumo[];
  readonly pilares: readonly PilarDoResumo[];
  readonly indicadores: readonly IndicadorDoResumo[];
  readonly planos_acao: readonly PlanoDoResumo[];
  readonly piaps: readonly PiapDoResumo[];
  readonly comentarios: readonly ComentarioDoResumo[];
  readonly presentes: number;
  readonly ausentes: number;
  readonly pilar_mais_demorado: string;
}

export function apresentarResumoDaReuniao(
  dados: DadosDoResumoDaReuniao,
  medicao: Medicao,
): ResumoDaReuniaoApresentado {
  const pilares = dados.pilares.map(apresentarPilar);
  const presenca = resumirPresenca(dados.participantes);

  return {
    tempo_ms: medicao.tempoMs,
    consultas_sql: medicao.consultasSql,
    reuniao: apresentarReuniao(dados.reuniao),
    tempo_total_pilares_segundos: pilares.reduce((soma, pilar) => soma + pilar.timer_segundos, 0),
    participantes: dados.participantes.map(apresentarParticipante),
    pilares,
    indicadores: dados.medicoes.map(apresentarIndicador),
    planos_acao: dados.planos.map(apresentarPlano),
    piaps: dados.piaps.map(apresentarPiap),
    comentarios: dados.comentarios.map(apresentarComentario),
    presentes: presenca.presentes,
    ausentes: presenca.ausentes,
    pilar_mais_demorado: pilarMaisDemorado(
      pilares.map((pilar) => ({ descricao: pilar.descricao, timerSegundos: pilar.timer_segundos })),
    ),
  };
}

function apresentarReuniao(reuniao: DadosDaReuniao): ReuniaoDoResumo {
  return {
    id: Number(reuniao.id),
    planta_id: reuniao.plantaId ?? 0,
    planta: reuniao.planta ? { nome: reuniao.planta.nome, codigo: reuniao.planta.codigo } : null,
    nivel: reuniao.nivel,
    data_reuniao: formatarData(reuniao.dataReuniao),
    dia_semana: reuniao.diaSemana ?? '',
    inicio: formatarDataHora(reuniao.inicio),
    fim: formatarDataHora(reuniao.fim),
    status: reuniao.status ?? '',
    campo_timer_segundos: reuniao.campoTimerSegundos ?? 0,
    resumo_texto: reuniao.resumoTexto ?? '',
  };
}

function apresentarParticipante(participante: ParticipanteDaReuniao): ParticipanteDoResumo {
  return {
    pessoa_id: participante.pessoaId,
    nome: participante.pessoa?.nome ?? PESSOA_SEM_CADASTRO,
    email: participante.pessoa?.email ?? null,
    cargo: participante.pessoa?.cargo ?? null,
    presente: participante.presente === true,
    papel: participante.papel ?? PAPEL_SEM_REGISTRO,
  };
}

function apresentarPilar(pilar: PilarDaReuniao): PilarDoResumo {
  return {
    pilar_id: pilar.pilarId,
    descricao: pilar.pilar?.descricao ?? PILAR_SEM_CADASTRO,
    ordem: pilar.pilar?.ordem ?? 0,
    timer_segundos: pilar.timerSegundos ?? 0,
    observacao: pilar.observacao ?? '',
  };
}

function apresentarIndicador(medicao: MedicaoDaReuniao): IndicadorDoResumo {
  const indicador = medicao.indicador ? Indicador.restaurar(medicao.indicador) : null;
  const valor = MedicaoDeIndicador.restaurar(medicao);
  const meta = resolverMetaDoPeriodo(medicao.metaCadastrada, indicador);

  return {
    id: Number(medicao.id),
    indicador_id: medicao.indicadorId ?? 0,
    nome: indicador?.nome ?? INDICADOR_SEM_CADASTRO,
    unidade: indicador?.unidade ?? UNIDADE_SEM_CADASTRO,
    periodo: formatarData(medicao.periodo),
    real: valor.real,
    acumulado: medicao.acumulado ?? 0,
    override_valor: valor.overrideValor,
    valor_efetivo: valor.valorEfetivo,
    origem: medicao.origem ?? ORIGEM_SEM_REGISTRO,
    semaforo: indicador?.classificar(valor.valorEfetivo) ?? SEMAFORO_SEM_INDICADOR,
    meta: meta.meta,
    tipo_periodo: meta.tipoPeriodo,
  };
}

function apresentarPlano(plano: PlanoDaReuniao): PlanoDoResumo {
  return {
    id: Number(plano.id),
    dono: plano.dono ? { id: plano.dono.id, nome: plano.dono.nome, cargo: plano.dono.cargo } : null,
    descricao: plano.descricao ?? '',
    prazo: formatarData(plano.prazo),
    status: plano.status ?? '',
    semaforo: plano.semaforo ?? '',
    concluido: plano.concluido === true,
    comentarios: plano.comentarios.map((comentario) => ({
      texto: comentario.texto,
      criado_em: formatarDataHora(comentario.criadoEm),
    })),
  };
}

function apresentarPiap(piap: PiapDaReuniao): PiapDoResumo {
  return {
    id: Number(piap.id),
    criado_por_id: piap.criadoPor ?? 0,
    problema: piap.problema,
    impacto: piap.impacto,
    acao_imediata: piap.acaoImediata,
    top3: piap.top3 === true,
    go_and_see: piap.goAndSee === true,
    suporte_solicitado: piap.suporteSolicitado === true,
    status: piap.status,
    criado_em: formatarDataHora(piap.criadoEm),
    escalonamentos: piap.escalonamentos.map(apresentarEscalonamento),
  };
}

function apresentarEscalonamento(escalonamento: EscalonamentoDoPiap): EscalonamentoDoResumo {
  return {
    id: Number(escalonamento.id),
    nivel_origem: escalonamento.nivelOrigem ?? '',
    nivel_destino: escalonamento.nivelDestino ?? '',
    campo_escalonado_id:
      escalonamento.campoEscalonadoId === null ? null : Number(escalonamento.campoEscalonadoId),
    motivo: escalonamento.motivo ?? '',
  };
}

function apresentarComentario(comentario: ComentarioDaReuniao): ComentarioDoResumo {
  return {
    id: Number(comentario.id),
    autor: comentario.autor ?? AUTOR_SEM_CADASTRO,
    texto: comentario.texto,
    criado_em: formatarDataHora(comentario.criadoEm),
  };
}
