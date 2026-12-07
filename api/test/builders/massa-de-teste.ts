import {
  type Comentario,
  type DashboardSnapshot,
  type Escalonamento,
  type Indicador,
  type IndicadorValor,
  type MetaIndicador,
  type Pessoa,
  type Piap,
  type Pilar,
  type PlanoAcao,
  type Planta,
  Prisma,
  type Reuniao,
  type ReuniaoPilar,
  type ReuniaoUsuario,
} from '@/generated/prisma/client';
import { type PrismaService } from '@/shared/prisma';

export const DIA_PADRAO = '2026-03-10';

export const INDICADORES_DO_LEGADO = [
  { id: 1, nome: 'Delay', unidade: '%', meta: 8, limiteVerde: 4, limiteAmarelo: 8 },
  { id: 2, nome: 'Speed Loss', unidade: '%', meta: 10, limiteVerde: 5, limiteAmarelo: 10 },
  { id: 3, nome: 'Waste', unidade: '%', meta: 5, limiteVerde: 2.5, limiteAmarelo: 5 },
  { id: 4, nome: 'OEE', unidade: '%', meta: 85, limiteVerde: 85, limiteAmarelo: 75 },
] as const;

export const PILARES_DO_LEGADO = [
  { id: 1, descricao: 'Segurança', ordem: 1 },
  { id: 2, descricao: 'Qualidade', ordem: 2 },
  { id: 3, descricao: 'Entrega', ordem: 3 },
  { id: 4, descricao: 'Custo', ordem: 4 },
  { id: 5, descricao: 'Gente', ordem: 5 },
  { id: 6, descricao: 'Meio Ambiente', ordem: 6 },
] as const;

type Com<Entrada, Obrigatorios extends keyof Entrada> = Partial<Entrada> &
  Required<Pick<Entrada, Obrigatorios>>;

export function dia(texto: string = DIA_PADRAO): Date {
  return new Date(`${texto}T00:00:00.000Z`);
}

export function instante(texto: string): Date {
  return new Date(`${texto.replace(' ', 'T')}.000Z`);
}

export class MassaDeTeste {
  private sequencia = 0;

  constructor(private readonly prisma: PrismaService) {}

  async indicadoresDoLegado(): Promise<Indicador[]> {
    await this.prisma.indicador.createMany({ data: [...INDICADORES_DO_LEGADO] });
    return this.prisma.indicador.findMany({ orderBy: { id: 'asc' } });
  }

  async pilaresDoLegado(): Promise<Pilar[]> {
    await this.prisma.pilar.createMany({ data: [...PILARES_DO_LEGADO] });
    return this.prisma.pilar.findMany({ orderBy: { id: 'asc' } });
  }

  planta(dados: Partial<Prisma.PlantaUncheckedCreateInput> = {}): Promise<Planta> {
    const numero = this.proximo();
    return this.prisma.planta.create({
      data: { nome: `Planta ${numero}`, codigo: `PL-${numero}`, ativa: true, ...dados },
    });
  }

  pessoa(dados: Partial<Prisma.PessoaUncheckedCreateInput> = {}): Promise<Pessoa> {
    const numero = this.proximo();
    return this.prisma.pessoa.create({
      data: {
        nome: `Colaborador ${numero}`,
        email: `colaborador${numero}@teste.local`,
        cargo: 'Operador de Linha',
        ...dados,
      },
    });
  }

  pilar(dados: Partial<Prisma.PilarUncheckedCreateInput> = {}): Promise<Pilar> {
    const numero = this.proximo();
    return this.prisma.pilar.create({
      data: { descricao: `Pilar ${numero}`, ordem: numero, ...dados },
    });
  }

  indicador(dados: Partial<Prisma.IndicadorUncheckedCreateInput> = {}): Promise<Indicador> {
    return this.prisma.indicador.create({
      data: { nome: 'Delay', unidade: '%', meta: 8, limiteVerde: 4, limiteAmarelo: 8, ...dados },
    });
  }

  reuniao(dados: Com<Prisma.ReuniaoUncheckedCreateInput, 'plantaId'>): Promise<Reuniao> {
    return this.prisma.reuniao.create({
      data: {
        nivel: 'N1',
        dataReuniao: dia(),
        diaSemana: 'terça-feira',
        inicio: instante(`${DIA_PADRAO} 07:00:00`),
        fim: instante(`${DIA_PADRAO} 07:45:00`),
        status: 'CONCLUIDA',
        campoTimerSegundos: 600,
        resumoTexto: 'Síntese da reunião de teste.',
        ...dados,
      },
    });
  }

  presenca(
    dados: Com<Prisma.ReuniaoUsuarioUncheckedCreateInput, 'reuniaoId' | 'pessoaId'>,
  ): Promise<ReuniaoUsuario> {
    return this.prisma.reuniaoUsuario.create({
      data: { presente: true, papel: 'Participante', ...dados },
    });
  }

  pilarDaReuniao(
    dados: Com<Prisma.ReuniaoPilarUncheckedCreateInput, 'reuniaoId' | 'pilarId'>,
  ): Promise<ReuniaoPilar> {
    return this.prisma.reuniaoPilar.create({
      data: { timerSegundos: 120, observacao: 'Pauta revisada.', ...dados },
    });
  }

  medicao(
    dados: Com<Prisma.IndicadorValorUncheckedCreateInput, 'plantaId' | 'indicadorId'>,
  ): Promise<IndicadorValor> {
    return this.prisma.indicadorValor.create({
      data: {
        periodo: dia(),
        real: 3,
        acumulado: 3,
        overrideValor: null,
        origem: 'TELEMETRIA',
        payload: { fonte: 'TELEMETRIA' },
        ...dados,
      },
    });
  }

  meta(
    dados: Com<Prisma.MetaIndicadorUncheckedCreateInput, 'plantaId' | 'indicadorId'>,
  ): Promise<MetaIndicador> {
    return this.prisma.metaIndicador.create({
      data: { periodo: dia(), valor: '8', tipoPeriodo: 'DIA', ...dados },
    });
  }

  planoDeAcao(
    dados: Com<Prisma.PlanoAcaoUncheckedCreateInput, 'reuniaoId' | 'plantaId'>,
  ): Promise<PlanoAcao> {
    const numero = this.proximo();
    return this.prisma.planoAcao.create({
      data: {
        descricao: `Contramedida ${numero}`,
        prazo: dia(),
        status: 'EM_ANDAMENTO',
        semaforo: 'VERDE',
        concluido: false,
        ...dados,
      },
    });
  }

  piap(dados: Com<Prisma.PiapUncheckedCreateInput, 'plantaId' | 'reuniaoId'>): Promise<Piap> {
    const numero = this.proximo();
    return this.prisma.piap.create({
      data: {
        problema: `Desvio operacional ${numero}`,
        impacto: 'Impacto estimado em perda de ritmo',
        acaoImediata: 'Contenção aplicada pelo turno',
        top3: false,
        goAndSee: false,
        suporteSolicitado: false,
        status: 'ABERTO',
        criadoEm: instante(`${DIA_PADRAO} 08:15:00`),
        ...dados,
      },
    });
  }

  escalonamento(
    dados: Com<Prisma.EscalonamentoUncheckedCreateInput, 'piapId'>,
  ): Promise<Escalonamento> {
    return this.prisma.escalonamento.create({
      data: {
        nivelOrigem: 'N1',
        nivelDestino: 'N2',
        campoEscalonadoId: null,
        motivo: 'Subida por necessidade de decisão no nível superior.',
        criadoEm: instante(`${DIA_PADRAO} 09:00:00`),
        ...dados,
      },
    });
  }

  comentario(
    dados: Com<Prisma.ComentarioUncheckedCreateInput, 'entidadeTipo' | 'entidadeId'>,
  ): Promise<Comentario> {
    const numero = this.proximo();
    return this.prisma.comentario.create({
      data: {
        texto: `Registro de acompanhamento ${numero}`,
        criadoEm: instante(`${DIA_PADRAO} 12:30:00`),
        ...dados,
      },
    });
  }

  snapshot(
    dados: Com<Prisma.DashboardSnapshotUncheckedCreateInput, 'plantaId'>,
  ): Promise<DashboardSnapshot> {
    return this.prisma.dashboardSnapshot.create({
      data: {
        periodo: dia(),
        delay: 3,
        speedLoss: 4,
        waste: 2,
        oee: 86,
        kpiJson: { tendencia: 'ESTAVEL' },
        recalculado: false,
        ...dados,
      },
    });
  }

  private proximo(): number {
    this.sequencia += 1;
    return this.sequencia;
  }
}
