import { Prisma } from '@/generated/prisma/client';
import { type DadosDaReuniao } from '@/modules/reunioes/application';

export interface LinhaDaReuniao {
  readonly id: bigint;
  readonly plantaId: number | null;
  readonly plantaNome: string | null;
  readonly plantaCodigo: string | null;
  readonly nivel: string;
  readonly dataReuniao: Date;
  readonly diaSemana: string | null;
  readonly inicio: Date | null;
  readonly fim: Date | null;
  readonly status: string | null;
  readonly campoTimerSegundos: number | null;
  readonly resumoTexto: string | null;
}

export const SELECAO_DA_REUNIAO_COM_PLANTA = Prisma.sql`
  SELECT r.id,
         r.planta_id AS "plantaId",
         p.nome AS "plantaNome",
         p.codigo AS "plantaCodigo",
         r.nivel,
         r.data_reuniao AS "dataReuniao",
         r.dia_semana AS "diaSemana",
         r.inicio,
         r.fim,
         r.status,
         r.campo_timer_segundos AS "campoTimerSegundos",
         r.resumo_texto AS "resumoTexto"
    FROM reuniao r
    LEFT JOIN planta p ON p.id = r.planta_id`;

export function paraDadosDaReuniao({
  plantaNome,
  plantaCodigo,
  ...reuniao
}: LinhaDaReuniao): DadosDaReuniao {
  return {
    ...reuniao,
    planta:
      plantaNome === null || plantaCodigo === null
        ? null
        : { nome: plantaNome, codigo: plantaCodigo },
  };
}
