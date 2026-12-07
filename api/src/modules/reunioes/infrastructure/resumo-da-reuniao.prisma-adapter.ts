import { Injectable } from '@nestjs/common';
import {
  type ComentarioDaReuniao,
  type ComentarioDoPlano,
  type DadosDoResumoDaReuniao,
  type MedicaoDaReuniao,
  type ParticipanteDaReuniao,
  type PiapDaReuniao,
  type PilarDaReuniao,
  type PlanoDaReuniao,
  type ResumoDaReuniaoPort,
} from '@/modules/reunioes/application';
import { PrismaService } from '@/shared/prisma';
import {
  type LinhaDaReuniao,
  paraDadosDaReuniao,
  SELECAO_DA_REUNIAO_COM_PLANTA,
} from './linha-da-reuniao';

const COMENTARIO_DE_REUNIAO = 'REUNIAO';
const COMENTARIO_DE_PLANO = 'PLANO';

interface LinhaDoParticipante {
  readonly pessoaId: number;
  readonly presente: boolean | null;
  readonly papel: string | null;
  readonly nome: string | null;
  readonly email: string | null;
  readonly cargo: string | null;
}

interface LinhaDoPilar {
  readonly pilarId: number;
  readonly timerSegundos: number | null;
  readonly observacao: string | null;
  readonly descricao: string | null;
  readonly ordem: number | null;
}

interface LinhaDaMedicao {
  readonly id: bigint;
  readonly indicadorId: number | null;
  readonly periodo: Date | null;
  readonly real: number | null;
  readonly acumulado: number | null;
  readonly overrideValor: string | null;
  readonly origem: string | null;
  readonly indicadorNome: string | null;
  readonly unidade: string | null;
  readonly meta: number | null;
  readonly limiteVerde: number | null;
  readonly limiteAmarelo: number | null;
  readonly metaId: bigint | null;
  readonly metaValor: string | null;
  readonly metaTipoPeriodo: string | null;
}

interface LinhaDoPlano {
  readonly id: bigint;
  readonly donoId: number | null;
  readonly donoNome: string | null;
  readonly donoCargo: string | null;
  readonly descricao: string | null;
  readonly prazo: Date | null;
  readonly status: string | null;
  readonly semaforo: string | null;
  readonly concluido: boolean | null;
}

interface LinhaDoComentario {
  readonly id: bigint;
  readonly entidadeTipo: string;
  readonly entidadeId: bigint;
  readonly autor: string | null;
  readonly texto: string | null;
  readonly criadoEm: Date | null;
}

@Injectable()
export class ResumoDaReuniaoPrisma implements ResumoDaReuniaoPort {
  constructor(private readonly prisma: PrismaService) {}

  async buscar(reuniaoId: number): Promise<DadosDoResumoDaReuniao | null> {
    const reuniao = (
      await this.prisma.$queryRaw<LinhaDaReuniao[]>`
        ${SELECAO_DA_REUNIAO_COM_PLANTA}
        WHERE r.id = ${reuniaoId}`
    ).at(0);

    if (!reuniao) {
      return null;
    }

    const [participantes, pilares, medicoes, planos, comentarios, piaps] = await Promise.all([
      this.participantes(reuniao.id),
      this.pilares(reuniao.id),
      this.medicoes(reuniao.id, reuniao.plantaId),
      this.planos(reuniao.id),
      this.comentarios(reuniao.id),
      this.piaps(reuniao.id),
    ]);
    const comentariosPorPlano = agruparComentariosPorPlano(comentarios);

    return {
      reuniao: paraDadosDaReuniao(reuniao),
      participantes,
      pilares,
      medicoes,
      planos: planos.map((plano) => ({
        ...plano,
        comentarios: comentariosPorPlano.get(plano.id) ?? [],
      })),
      piaps,
      comentarios: comentarios
        .filter((comentario) => comentario.entidadeTipo === COMENTARIO_DE_REUNIAO)
        .map(paraComentarioDaReuniao),
    };
  }

  private async participantes(reuniaoId: bigint): Promise<ParticipanteDaReuniao[]> {
    const linhas = await this.prisma.$queryRaw<LinhaDoParticipante[]>`
      SELECT ru.pessoa_id AS "pessoaId", ru.presente, ru.papel, pe.nome, pe.email, pe.cargo
        FROM reuniao_usuario ru
        LEFT JOIN pessoa pe ON pe.id = ru.pessoa_id
       WHERE ru.reuniao_id = ${reuniaoId}
       ORDER BY ru.pessoa_id`;

    return linhas.map(({ pessoaId, presente, papel, nome, email, cargo }) => ({
      pessoaId,
      presente,
      papel,
      pessoa: nome === null ? null : { nome, email, cargo },
    }));
  }

  private async pilares(reuniaoId: bigint): Promise<PilarDaReuniao[]> {
    const linhas = await this.prisma.$queryRaw<LinhaDoPilar[]>`
      SELECT rp.pilar_id AS "pilarId", rp.timer_segundos AS "timerSegundos", rp.observacao,
             pi.descricao, pi.ordem
        FROM reuniao_pilar rp
        LEFT JOIN pilar pi ON pi.id = rp.pilar_id
       WHERE rp.reuniao_id = ${reuniaoId}
       ORDER BY rp.pilar_id`;

    return linhas.map(({ pilarId, timerSegundos, observacao, descricao, ordem }) => ({
      pilarId,
      timerSegundos,
      observacao,
      pilar: descricao === null || ordem === null ? null : { descricao, ordem },
    }));
  }

  private async medicoes(
    reuniaoId: bigint,
    plantaDaReuniao: number | null,
  ): Promise<MedicaoDaReuniao[]> {
    const linhas = await this.prisma.$queryRaw<LinhaDaMedicao[]>`
      SELECT iv.id, iv.indicador_id AS "indicadorId", iv.periodo, iv.real, iv.acumulado,
             iv.override_valor AS "overrideValor", iv.origem,
             i.nome AS "indicadorNome", i.unidade, i.meta,
             i.limite_verde AS "limiteVerde", i.limite_amarelo AS "limiteAmarelo",
             meta_do_dia.id AS "metaId", meta_do_dia.valor AS "metaValor",
             meta_do_dia.tipo_periodo AS "metaTipoPeriodo"
        FROM indicador_valor iv
        LEFT JOIN indicador i ON i.id = iv.indicador_id
        LEFT JOIN LATERAL (
              SELECT mi.id, mi.valor, mi.tipo_periodo
                FROM meta_indicador mi
               WHERE mi.planta_id = ${plantaDaReuniao}
                 AND mi.indicador_id = iv.indicador_id
                 AND mi.periodo = iv.periodo
               ORDER BY mi.id
               LIMIT 1
             ) meta_do_dia ON TRUE
       WHERE iv.reuniao_id = ${reuniaoId}
       ORDER BY iv.id`;

    return linhas.map((linha) => ({
      id: linha.id,
      indicadorId: linha.indicadorId,
      periodo: linha.periodo,
      real: linha.real,
      acumulado: linha.acumulado,
      overrideValor: linha.overrideValor,
      origem: linha.origem,
      indicador:
        linha.indicadorId === null || linha.indicadorNome === null
          ? null
          : {
              id: linha.indicadorId,
              nome: linha.indicadorNome,
              unidade: linha.unidade,
              meta: linha.meta,
              limiteVerde: linha.limiteVerde,
              limiteAmarelo: linha.limiteAmarelo,
            },
      metaCadastrada:
        linha.metaId === null
          ? null
          : { valor: linha.metaValor, tipoPeriodo: linha.metaTipoPeriodo },
    }));
  }

  private async planos(reuniaoId: bigint): Promise<Omit<PlanoDaReuniao, 'comentarios'>[]> {
    const linhas = await this.prisma.$queryRaw<LinhaDoPlano[]>`
      SELECT pa.id, pe.id AS "donoId", pe.nome AS "donoNome", pe.cargo AS "donoCargo",
             pa.descricao, pa.prazo, pa.status, pa.semaforo, pa.concluido
        FROM plano_acao pa
        LEFT JOIN pessoa pe ON pe.id = pa.dono_id
       WHERE pa.reuniao_id = ${reuniaoId}
       ORDER BY pa.id`;

    return linhas.map(({ donoId, donoNome, donoCargo, ...plano }) => ({
      ...plano,
      dono:
        donoId === null || donoNome === null
          ? null
          : { id: donoId, nome: donoNome, cargo: donoCargo },
    }));
  }

  private comentarios(reuniaoId: bigint): Promise<LinhaDoComentario[]> {
    return this.prisma.$queryRaw<LinhaDoComentario[]>`
      SELECT c.id, c.entidade_tipo AS "entidadeTipo", c.entidade_id AS "entidadeId",
             pe.nome AS autor, c.texto, c.criado_em AS "criadoEm"
        FROM (
              SELECT id, entidade_tipo, entidade_id, pessoa_id, texto, criado_em
                FROM comentario
               WHERE entidade_tipo = ${COMENTARIO_DE_REUNIAO} AND entidade_id = ${reuniaoId}
              UNION ALL
              SELECT c.id, c.entidade_tipo, c.entidade_id, c.pessoa_id, c.texto, c.criado_em
                FROM plano_acao pa
                JOIN comentario c ON c.entidade_tipo = ${COMENTARIO_DE_PLANO} AND c.entidade_id = pa.id
               WHERE pa.reuniao_id = ${reuniaoId}
             ) c
        LEFT JOIN pessoa pe ON pe.id = c.pessoa_id
       ORDER BY c.id`;
  }

  private async piaps(reuniaoId: bigint): Promise<PiapDaReuniao[]> {
    const piaps = await this.prisma.piap.findMany({
      where: { reuniaoId },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        criadoPor: true,
        problema: true,
        impacto: true,
        acaoImediata: true,
        top3: true,
        goAndSee: true,
        suporteSolicitado: true,
        status: true,
        criadoEm: true,
      },
    });

    if (piaps.length === 0) {
      return [];
    }

    const escalonamentos = await this.prisma.escalonamento.findMany({
      where: { piapId: { in: piaps.map((piap) => piap.id) } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        piapId: true,
        nivelOrigem: true,
        nivelDestino: true,
        campoEscalonadoId: true,
        motivo: true,
      },
    });

    return piaps.map((piap) => ({
      ...piap,
      escalonamentos: escalonamentos
        .filter((escalonamento) => escalonamento.piapId === piap.id)
        .map(({ piapId: _piapId, ...escalonamento }) => escalonamento),
    }));
  }
}

function agruparComentariosPorPlano(
  comentarios: readonly LinhaDoComentario[],
): ReadonlyMap<bigint, ComentarioDoPlano[]> {
  const porPlano = new Map<bigint, ComentarioDoPlano[]>();

  for (const { entidadeTipo, entidadeId, texto, criadoEm } of comentarios) {
    if (entidadeTipo === COMENTARIO_DE_PLANO) {
      porPlano.set(entidadeId, [...(porPlano.get(entidadeId) ?? []), { texto, criadoEm }]);
    }
  }

  return porPlano;
}

function paraComentarioDaReuniao({
  id,
  autor,
  texto,
  criadoEm,
}: LinhaDoComentario): ComentarioDaReuniao {
  return { id, autor, texto, criadoEm };
}
