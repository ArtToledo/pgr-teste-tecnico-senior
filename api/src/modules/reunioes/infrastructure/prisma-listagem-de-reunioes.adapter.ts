import { Injectable } from '@nestjs/common';
import { Prisma } from '@/generated/prisma/client';
import {
  type Contado,
  type FiltroDaListagemDeReunioes,
  type ListagemDeReunioesPort,
  type ReuniaoDaListagem,
} from '@/modules/reunioes/application';
import { type Turno } from '@/modules/reunioes/domain';
import { PrismaService } from '@/shared/prisma';
import {
  type LinhaDaReuniao,
  paraDadosDaReuniao,
  SELECAO_DA_REUNIAO_COM_PLANTA,
} from './linha-da-reuniao';

interface GrupoContadoPeloBanco {
  readonly reuniaoId: bigint | null;
  readonly _count: { readonly _all: number };
}

const CONTAR_TUDO = { _all: true } as const;

@Injectable()
export class PrismaListagemDeReunioes implements ListagemDeReunioesPort {
  constructor(private readonly prisma: PrismaService) {}

  async listar(filtro: FiltroDaListagemDeReunioes): Promise<readonly ReuniaoDaListagem[]> {
    const condicoes = condicoesDoFiltro(filtro);
    const linhas = await this.prisma.$queryRaw<LinhaDaReuniao[]>`
      ${SELECAO_DA_REUNIAO_COM_PLANTA}
      ${condicoes.length > 0 ? Prisma.sql`WHERE ${Prisma.join(condicoes, ' AND ')}` : Prisma.empty}
      ORDER BY r.id
      LIMIT ${filtro.quantidade}`;

    if (linhas.length === 0) {
      return [];
    }

    const daPagina = { reuniaoId: { in: linhas.map((linha) => linha.id) } };
    const [presencas, piaps, planos] = await Promise.all([
      this.prisma.reuniaoUsuario.groupBy({
        by: ['reuniaoId', 'presente', 'papel'],
        where: daPagina,
        _count: CONTAR_TUDO,
      }),
      this.prisma.piap.groupBy({ by: ['reuniaoId', 'top3'], where: daPagina, _count: CONTAR_TUDO }),
      this.prisma.planoAcao.groupBy({
        by: ['reuniaoId', 'concluido', 'status', 'semaforo'],
        where: daPagina,
        _count: CONTAR_TUDO,
      }),
    ]);

    const presencasPorReuniao = agruparPorReuniao(presencas, ({ presente, papel }) => ({
      presente,
      papel,
    }));
    const piapsPorReuniao = agruparPorReuniao(piaps, ({ top3 }) => ({ top3 }));
    const planosPorReuniao = agruparPorReuniao(planos, ({ concluido, status, semaforo }) => ({
      concluido,
      status,
      semaforo,
    }));

    return linhas.map((linha) => ({
      ...paraDadosDaReuniao(linha),
      presencas: presencasPorReuniao.get(linha.id) ?? [],
      piaps: piapsPorReuniao.get(linha.id) ?? [],
      planos: planosPorReuniao.get(linha.id) ?? [],
    }));
  }
}

function condicoesDoFiltro({
  plantaId,
  nivel,
  turno,
  aposId,
}: FiltroDaListagemDeReunioes): Prisma.Sql[] {
  return [
    plantaId === null ? null : Prisma.sql`r.planta_id = ${plantaId}::bigint`,
    nivel === null ? null : Prisma.sql`r.nivel = ${nivel}`,
    turno === null ? null : condicaoDoTurno(turno),
    aposId === null ? null : Prisma.sql`r.id > ${aposId}`,
  ].filter((condicao) => condicao !== null);
}

function condicaoDoTurno(turno: Turno): Prisma.Sql {
  const hora = Prisma.sql`EXTRACT(HOUR FROM r.inicio)`;
  const aPartirDoInicio = Prisma.sql`${hora} >= ${turno.horaInicial}`;
  const antesDoFim = Prisma.sql`${hora} < ${turno.horaFinal}`;

  return turno.atravessaMeiaNoite
    ? Prisma.sql`(${aPartirDoInicio} OR ${antesDoFim})`
    : Prisma.sql`${aPartirDoInicio} AND ${antesDoFim}`;
}

function agruparPorReuniao<G extends GrupoContadoPeloBanco, T>(
  grupos: readonly G[],
  camposDoGrupo: (grupo: G) => T,
): ReadonlyMap<bigint | null, Contado<T>[]> {
  const porReuniao = new Map<bigint | null, Contado<T>[]>();

  for (const grupo of grupos) {
    const daReuniao = porReuniao.get(grupo.reuniaoId) ?? [];
    daReuniao.push({ ...camposDoGrupo(grupo), quantidade: grupo._count._all });
    porReuniao.set(grupo.reuniaoId, daReuniao);
  }

  return porReuniao;
}
