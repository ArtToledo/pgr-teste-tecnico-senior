import { AppConfigService, carregarConfiguracao, type Configuracao } from '@/config';
import { ContextoDaRequisicao } from '@/shared/http';
import { PrismaService } from '@/shared/prisma';

export const TABELAS = [
  'comentario',
  'escalonamento',
  'piap',
  'plano_acao',
  'dashboard_snapshot',
  'meta_indicador',
  'indicador_valor',
  'reuniao_pilar',
  'reuniao_usuario',
  'reuniao',
  'pilar',
  'indicador',
  'pessoa',
  'planta',
] as const;

export interface BancoDeTeste {
  readonly prisma: PrismaService;
  readonly contexto: ContextoDaRequisicao;
}

export function configuracaoDeTeste(sobrescrever: Partial<Configuracao> = {}): AppConfigService {
  return new AppConfigService({ ...carregarConfiguracao(process.env), ...sobrescrever });
}

export function abrirBancoDeTeste(sobrescrever: Partial<Configuracao> = {}): BancoDeTeste {
  const contexto = new ContextoDaRequisicao();
  const prisma = new PrismaService(configuracaoDeTeste(sobrescrever), contexto);

  return { prisma, contexto };
}

export async function fecharBancoDeTeste(banco: BancoDeTeste): Promise<void> {
  await banco.prisma.onModuleDestroy();
}

export async function limparBanco(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABELAS.join(', ')} RESTART IDENTITY CASCADE`);
}

export async function contarComandosSql<T>(
  contexto: ContextoDaRequisicao,
  tarefa: () => Promise<T>,
): Promise<{ resultado: T; consultasSql: number }> {
  return contexto.executar(async () => {
    const resultado = await tarefa();
    return { resultado, consultasSql: contexto.medir().consultasSql };
  });
}
