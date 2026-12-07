import { Injectable } from '@nestjs/common';
import { formatarData } from '@/shared/domain';
import { PrismaService } from '@/shared/prisma';
import {
  type ConsultaDoDashboardPort,
  type DadosDoDashboard,
  type MedicaoRegistrada,
  type SnapshotRegistrado,
} from '@/modules/indicadores/application';
import { type MetaCadastrada } from '@/modules/indicadores/domain';

const MEDICOES_POR_DIA = 8;

interface LinhaDeMedicao {
  readonly id: bigint;
  readonly indicador_id: number | null;
  readonly periodo: Date;
  readonly real: number | null;
  readonly acumulado: number | null;
  readonly override_valor: string | null;
  readonly origem: string | null;
}

interface LinhaDeMeta {
  readonly indicador_id: number;
  readonly periodo: Date;
  readonly valor: string | null;
  readonly tipo_periodo: string | null;
}

type MedicoesPorDia = ReadonlyMap<string, readonly MedicaoRegistrada[]>;

@Injectable()
export class ConsultaDoDashboardPrisma implements ConsultaDoDashboardPort {
  constructor(private readonly prisma: PrismaService) {}

  async carregar(
    plantaId: number,
    quantidadeDeSnapshots: number,
  ): Promise<DadosDoDashboard | null> {
    const planta = await this.prisma.planta.findUnique({
      where: { id: plantaId },
      select: { id: true, nome: true, codigo: true },
    });

    if (!planta) {
      return null;
    }

    const snapshots = await this.prisma.dashboardSnapshot.findMany({
      where: { plantaId },
      orderBy: [{ periodo: 'desc' }, { id: 'desc' }],
      take: quantidadeDeSnapshots,
      select: {
        id: true,
        plantaId: true,
        periodo: true,
        delay: true,
        speedLoss: true,
        waste: true,
        oee: true,
        kpiJson: true,
        recalculado: true,
      },
    });
    const periodos = [
      ...new Set(snapshots.flatMap(({ periodo }) => (periodo ? [formatarData(periodo)] : []))),
    ];

    if (periodos.length === 0) {
      return {
        planta,
        indicadores: [],
        snapshots: snapshots.map((snapshot) => registrarSnapshot(snapshot, new Map())),
      };
    }

    const [medicoes, metas, indicadores] = await Promise.all([
      this.medicoesDoDia(plantaId, periodos),
      this.metasDoDia(plantaId, periodos),
      this.prisma.indicador.findMany({
        select: {
          id: true,
          nome: true,
          unidade: true,
          meta: true,
          limiteVerde: true,
          limiteAmarelo: true,
        },
      }),
    ]);
    const medicoesPorDia = agruparMedicoesPorDia(medicoes, indexarMetas(metas));

    return {
      planta,
      indicadores,
      snapshots: snapshots.map((snapshot) => registrarSnapshot(snapshot, medicoesPorDia)),
    };
  }

  private medicoesDoDia(plantaId: number, periodos: readonly string[]): Promise<LinhaDeMedicao[]> {
    return this.prisma.$queryRaw<LinhaDeMedicao[]>`
      SELECT medicao.id, medicao.indicador_id, medicao.periodo, medicao.real,
             medicao.acumulado, medicao.override_valor, medicao.origem
        FROM unnest(${periodos}::date[]) AS dia(periodo)
        CROSS JOIN LATERAL (
          SELECT id, indicador_id, periodo, real, acumulado, override_valor, origem
            FROM indicador_valor
           WHERE planta_id = ${plantaId}
             AND periodo = dia.periodo
           ORDER BY id
           LIMIT ${MEDICOES_POR_DIA}
        ) AS medicao
       ORDER BY medicao.periodo, medicao.id`;
  }

  private metasDoDia(plantaId: number, periodos: readonly string[]): Promise<LinhaDeMeta[]> {
    return this.prisma.$queryRaw<LinhaDeMeta[]>`
      SELECT DISTINCT ON (indicador_id, periodo) indicador_id, periodo, valor, tipo_periodo
        FROM meta_indicador
       WHERE planta_id = ${plantaId}
         AND indicador_id IS NOT NULL
         AND periodo = ANY(${periodos}::date[])
       ORDER BY indicador_id, periodo, id`;
  }
}

function chaveDaMeta(indicadorId: number, periodo: Date): string {
  return `${indicadorId}:${formatarData(periodo)}`;
}

function indexarMetas(metas: readonly LinhaDeMeta[]): ReadonlyMap<string, MetaCadastrada> {
  return new Map(
    metas.map((meta) => [
      chaveDaMeta(meta.indicador_id, meta.periodo),
      { valor: meta.valor, tipoPeriodo: meta.tipo_periodo },
    ]),
  );
}

function agruparMedicoesPorDia(
  linhas: readonly LinhaDeMedicao[],
  metas: ReadonlyMap<string, MetaCadastrada>,
): MedicoesPorDia {
  const porDia = new Map<string, MedicaoRegistrada[]>();

  for (const linha of linhas) {
    const periodo = formatarData(linha.periodo);
    const medicoes = porDia.get(periodo) ?? [];
    medicoes.push({
      id: linha.id,
      indicadorId: linha.indicador_id,
      real: linha.real,
      acumulado: linha.acumulado,
      overrideValor: linha.override_valor,
      origem: linha.origem,
      meta:
        linha.indicador_id === null
          ? null
          : (metas.get(chaveDaMeta(linha.indicador_id, linha.periodo)) ?? null),
    });
    porDia.set(periodo, medicoes);
  }

  return porDia;
}

type SnapshotLido = Omit<SnapshotRegistrado, 'kpiJson' | 'medicoesDoDia'> & {
  readonly kpiJson: unknown;
};

function registrarSnapshot(
  snapshot: SnapshotLido,
  medicoesPorDia: MedicoesPorDia,
): SnapshotRegistrado {
  return {
    id: snapshot.id,
    plantaId: snapshot.plantaId,
    periodo: snapshot.periodo,
    delay: snapshot.delay,
    speedLoss: snapshot.speedLoss,
    waste: snapshot.waste,
    oee: snapshot.oee,
    kpiJson: snapshot.kpiJson === null ? null : JSON.stringify(snapshot.kpiJson),
    recalculado: snapshot.recalculado,
    medicoesDoDia: snapshot.periodo
      ? (medicoesPorDia.get(formatarData(snapshot.periodo)) ?? [])
      : [],
  };
}
