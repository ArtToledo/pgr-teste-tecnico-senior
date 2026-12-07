import { Injectable } from '@nestjs/common';
import { Prisma } from '@/generated/prisma/client';
import {
  type ComentarioDoPiap,
  COMENTARIOS_RECENTES_POR_PIAP,
  type ConsultaDePiapsPort,
  type EscalonamentoDoPiap,
  type FiltroDePiaps,
  type PiapComCadeia,
} from '@/modules/ocorrencias/application';
import { PrismaService } from '@/shared/prisma';

const ENTIDADE_PIAP = 'PIAP';

interface LinhaDePiap {
  readonly id: bigint;
  readonly planta_id: number | null;
  readonly reuniao_id: bigint | null;
  readonly problema: string | null;
  readonly impacto: string | null;
  readonly acao_imediata: string | null;
  readonly top3: boolean | null;
  readonly go_and_see: boolean | null;
  readonly suporte_solicitado: boolean | null;
  readonly status: string | null;
  readonly criado_em: Date | null;
  readonly autor_id: number | null;
  readonly autor_nome: string | null;
  readonly autor_cargo: string | null;
}

interface LinhaDeComentario {
  readonly piap_id: bigint;
  readonly id: bigint;
  readonly nome_do_autor: string | null;
  readonly texto: string | null;
  readonly criado_em: Date | null;
}

@Injectable()
export class ConsultaDePiapsPrisma implements ConsultaDePiapsPort {
  constructor(private readonly prisma: PrismaService) {}

  async listar(filtro: FiltroDePiaps): Promise<readonly PiapComCadeia[]> {
    const linhas = await this.buscarPiaps(filtro);

    if (linhas.length === 0) {
      return [];
    }

    const ids = linhas.map((linha) => linha.id);
    const [escalonamentos, comentarios] = await Promise.all([
      this.buscarEscalonamentos(ids),
      this.buscarComentariosRecentes(ids),
    ]);

    return linhas.map((linha) => ({
      id: linha.id,
      plantaId: linha.planta_id,
      reuniaoId: linha.reuniao_id,
      autor:
        linha.autor_id === null || linha.autor_nome === null
          ? null
          : { id: linha.autor_id, nome: linha.autor_nome, cargo: linha.autor_cargo },
      problema: linha.problema,
      impacto: linha.impacto,
      acaoImediata: linha.acao_imediata,
      top3: linha.top3,
      goAndSee: linha.go_and_see,
      suporteSolicitado: linha.suporte_solicitado,
      status: linha.status,
      criadoEm: linha.criado_em,
      escalonamentos: escalonamentos.get(linha.id) ?? [],
      comentarios: comentarios.get(linha.id) ?? [],
    }));
  }

  private buscarPiaps(filtro: FiltroDePiaps): Promise<LinhaDePiap[]> {
    const condicoes = [Prisma.sql`TRUE`];

    if (filtro.status !== undefined) {
      condicoes.push(Prisma.sql`UPPER(p.status) = ${filtro.status}`);
    }

    if (filtro.top3 !== undefined) {
      condicoes.push(Prisma.sql`p.top3 = ${filtro.top3}`);
    }

    if (filtro.cursor !== null) {
      condicoes.push(Prisma.sql`p.id > ${filtro.cursor}`);
    }

    return this.prisma.$queryRaw<LinhaDePiap[]>`
      SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata,
             p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em,
             autor.id AS autor_id, autor.nome AS autor_nome, autor.cargo AS autor_cargo
      FROM piap p
      LEFT JOIN pessoa autor ON autor.id = p.criado_por
      WHERE ${Prisma.join(condicoes, ' AND ')}
      ORDER BY p.id ASC
      LIMIT ${filtro.quantidade}`;
  }

  private async buscarEscalonamentos(
    piapIds: readonly bigint[],
  ): Promise<Map<bigint, EscalonamentoDoPiap[]>> {
    const escalonamentos = await this.prisma.escalonamento.findMany({
      where: { piapId: { in: [...piapIds] } },
      select: {
        id: true,
        piapId: true,
        nivelOrigem: true,
        nivelDestino: true,
        campoEscalonadoId: true,
        motivo: true,
        criadoEm: true,
      },
      orderBy: { id: 'asc' },
    });

    return agruparPor(escalonamentos, ({ piapId, ...escalonamento }) => [piapId, escalonamento]);
  }

  private async buscarComentariosRecentes(
    piapIds: readonly bigint[],
  ): Promise<Map<bigint, ComentarioDoPiap[]>> {
    const linhas = await this.prisma.$queryRaw<LinhaDeComentario[]>`
      SELECT alvo.piap_id, recente.id, autor.nome AS nome_do_autor, recente.texto, recente.criado_em
      FROM unnest(${[...piapIds]}::bigint[]) AS alvo(piap_id)
      CROSS JOIN LATERAL (
        SELECT c.id, c.pessoa_id, c.texto, c.criado_em
        FROM comentario c
        WHERE c.entidade_tipo = ${ENTIDADE_PIAP} AND c.entidade_id = alvo.piap_id
        ORDER BY c.criado_em DESC, c.id DESC
        LIMIT ${COMENTARIOS_RECENTES_POR_PIAP}
      ) recente
      LEFT JOIN pessoa autor ON autor.id = recente.pessoa_id
      ORDER BY alvo.piap_id, recente.criado_em DESC, recente.id DESC`;

    return agruparPor(linhas, (linha) => [
      linha.piap_id,
      {
        id: linha.id,
        nomeDoAutor: linha.nome_do_autor,
        texto: linha.texto,
        criadoEm: linha.criado_em,
      },
    ]);
  }
}

function agruparPor<Linha, Item>(
  linhas: readonly Linha[],
  separar: (linha: Linha) => readonly [bigint | null, Item],
): Map<bigint, Item[]> {
  const grupos = new Map<bigint, Item[]>();

  for (const linha of linhas) {
    const [chave, item] = separar(linha);

    if (chave === null) {
      continue;
    }

    const grupo = grupos.get(chave);

    if (grupo) {
      grupo.push(item);
    } else {
      grupos.set(chave, [item]);
    }
  }

  return grupos;
}
