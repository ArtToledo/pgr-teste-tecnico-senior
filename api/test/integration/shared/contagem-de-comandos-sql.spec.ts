import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';
import { MassaDeTeste } from '@test/builders';

describe('contagem real de comandos SQL por requisicao', () => {
  let banco: BancoDeTeste;

  beforeAll(async () => {
    banco = abrirBancoDeTeste({ maximoDeConexoes: 1 });
    await limparBanco(banco.prisma);
    const massa = new MassaDeTeste(banco.prisma);
    const planta = await massa.planta();
    await massa.reuniao({ plantaId: planta.id });
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  it('conta um comando por consulta do Prisma', async () => {
    const { consultasSql } = await contarComandosSql(banco.contexto, async () => {
      await banco.prisma.planta.findMany();
      await banco.prisma.reuniao.count();
    });

    expect(consultasSql).toBe(2);
  });

  it('conta consulta crua parametrizada', async () => {
    const { resultado, consultasSql } = await contarComandosSql(
      banco.contexto,
      () =>
        banco.prisma.$queryRaw<
          { total: bigint }[]
        >`SELECT count(*) AS total FROM reuniao WHERE nivel = ${'N1'}`,
    );

    expect(resultado[0].total).toBe(1n);
    expect(consultasSql).toBe(1);
  });

  it('conta BEGIN e COMMIT de uma transacao, que tambem sao comandos enviados ao banco', async () => {
    const { consultasSql } = await contarComandosSql(banco.contexto, () =>
      banco.prisma.$transaction([banco.prisma.planta.count(), banco.prisma.reuniao.count()]),
    );

    expect(consultasSql).toBe(4);
  });

  it('nao vaza contagem entre requisicoes concorrentes, mesmo com o pool disputado', async () => {
    const requisicao = (consultas: number) =>
      contarComandosSql(banco.contexto, async () => {
        for (let i = 0; i < consultas; i += 1) {
          await banco.prisma.$queryRaw`SELECT 1 FROM pg_sleep(0.01)`;
        }
      });

    const medicoes = await Promise.all([
      requisicao(3),
      requisicao(1),
      requisicao(5),
      requisicao(2),
    ]);

    expect(medicoes.map((medicao) => medicao.consultasSql)).toEqual([3, 1, 5, 2]);
  });

  it('nao conta comando feito fora de uma requisicao', async () => {
    await banco.prisma.planta.count();

    expect(banco.contexto.medir().consultasSql).toBe(0);
  });
});
