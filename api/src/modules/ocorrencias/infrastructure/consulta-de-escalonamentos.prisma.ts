import { Injectable } from '@nestjs/common';
import {
  type ConsultaDeEscalonamentosPort,
  type EloDaCadeia,
  type FiltroDeEscalonamentos,
  type TrilhaDeEscalonamentos,
} from '@/modules/ocorrencias/application';
import { PROFUNDIDADE_MAXIMA_DA_CADEIA } from '@/modules/ocorrencias/domain';
import { PrismaService } from '@/shared/prisma';

const SALTOS_PARA_TRAS = PROFUNDIDADE_MAXIMA_DA_CADEIA - 1;

interface LinhaDoElo {
  readonly id: bigint;
  readonly nivel_origem: string | null;
  readonly nivel_destino: string | null;
  readonly campo_escalonado_id: bigint | null;
}

@Injectable()
export class ConsultaDeEscalonamentosPrisma implements ConsultaDeEscalonamentosPort {
  constructor(private readonly prisma: PrismaService) {}

  async listar(filtro: FiltroDeEscalonamentos): Promise<TrilhaDeEscalonamentos> {
    const escalonamentos = await this.prisma.escalonamento.findMany({
      where: {
        nivelOrigem: filtro.nivelOrigem,
        nivelDestino: filtro.nivelDestino,
        id: filtro.cursor === null ? undefined : { gt: filtro.cursor },
      },
      select: {
        id: true,
        piapId: true,
        nivelOrigem: true,
        nivelDestino: true,
        campoEscalonadoId: true,
        motivo: true,
        criadoEm: true,
        piap: { select: { problema: true, status: true, plantaId: true } },
      },
      orderBy: { id: 'asc' },
      take: filtro.quantidade,
    });

    const anterioresDiretos = escalonamentos
      .map((escalonamento) => escalonamento.campoEscalonadoId)
      .filter((id): id is bigint => id !== null && id > 0n);

    return {
      escalonamentos,
      anteriores: await this.buscarCadeiaParaTras(anterioresDiretos),
    };
  }

  private async buscarCadeiaParaTras(anterioresDiretos: bigint[]): Promise<EloDaCadeia[]> {
    if (anterioresDiretos.length === 0) {
      return [];
    }

    const linhas = await this.prisma.$queryRaw<LinhaDoElo[]>`
      WITH RECURSIVE cadeia AS (
        SELECT e.id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, 1 AS salto
        FROM escalonamento e
        WHERE e.id = ANY(${anterioresDiretos}::bigint[])
        UNION ALL
        SELECT e.id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, cadeia.salto + 1
        FROM cadeia
        JOIN escalonamento e ON e.id = cadeia.campo_escalonado_id
        WHERE cadeia.salto < ${SALTOS_PARA_TRAS} AND cadeia.campo_escalonado_id > 0
      )
      SELECT DISTINCT id, nivel_origem, nivel_destino, campo_escalonado_id
      FROM cadeia
      ORDER BY id ASC`;

    return linhas.map((linha) => ({
      id: linha.id,
      nivelOrigem: linha.nivel_origem,
      nivelDestino: linha.nivel_destino,
      campoEscalonadoId: linha.campo_escalonado_id,
    }));
  }
}
