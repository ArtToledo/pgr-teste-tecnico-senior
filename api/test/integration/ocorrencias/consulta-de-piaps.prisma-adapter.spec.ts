import { type Pessoa, type Planta, type Prisma, type Reuniao } from '@/generated/prisma/client';
import { ListarPiapsUseCase } from '@/modules/ocorrencias/application';
import { ConsultaDePiapsPrisma } from '@/modules/ocorrencias/infrastructure';
import { instante, MassaDeTeste } from '@test/builders';
import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';

const TETO_DE_COMANDOS_SQL = 5;
const TODOS = { cursor: null, quantidade: 100 } as const;

describe('ConsultaDePiapsPrisma', () => {
  let banco: BancoDeTeste;
  let massa: MassaDeTeste;
  let consulta: ConsultaDePiapsPrisma;
  let planta: Planta;
  let reuniao: Reuniao;
  let autor: Pessoa;

  beforeAll(() => {
    banco = abrirBancoDeTeste();
    consulta = new ConsultaDePiapsPrisma(banco.prisma);
  });

  beforeEach(async () => {
    await limparBanco(banco.prisma);
    massa = new MassaDeTeste(banco.prisma);
    planta = await massa.planta();
    reuniao = await massa.reuniao({ plantaId: planta.id });
    autor = await massa.pessoa({ nome: 'Ana Souza', cargo: 'Supervisora' });
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  const novoPiap = (dados: Partial<Prisma.PiapUncheckedCreateInput> = {}) =>
    massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id, ...dados });

  it('traz o PIAP com o autor e os escalonamentos em ordem de id, mesmo fora da ordem fisica', async () => {
    const piap = await novoPiap({ criadoPor: autor.id, top3: true });
    const primeiro = await massa.escalonamento({ piapId: piap.id });
    const segundo = await massa.escalonamento({
      piapId: piap.id,
      nivelOrigem: 'N2',
      nivelDestino: 'N3',
      campoEscalonadoId: primeiro.id,
    });
    await banco.prisma.escalonamento.update({
      where: { id: primeiro.id },
      data: { motivo: primeiro.motivo },
    });

    const [encontrado] = await consulta.listar(TODOS);

    expect(encontrado).toMatchObject({
      id: piap.id,
      plantaId: planta.id,
      reuniaoId: reuniao.id,
      autor: { id: autor.id, nome: 'Ana Souza', cargo: 'Supervisora' },
      top3: true,
      status: 'ABERTO',
      criadoEm: instante('2026-03-10 08:15:00'),
    });
    expect(encontrado.escalonamentos).toEqual([
      {
        id: primeiro.id,
        nivelOrigem: 'N1',
        nivelDestino: 'N2',
        campoEscalonadoId: null,
        motivo: primeiro.motivo,
        criadoEm: primeiro.criadoEm,
      },
      {
        id: segundo.id,
        nivelOrigem: 'N2',
        nivelDestino: 'N3',
        campoEscalonadoId: primeiro.id,
        motivo: segundo.motivo,
        criadoEm: segundo.criadoEm,
      },
    ]);
  });

  it('PIAP sem criado_por vem sem autor', async () => {
    await novoPiap({ criadoPor: null });

    const [encontrado] = await consulta.listar(TODOS);

    expect(encontrado.autor).toBeNull();
    expect(encontrado.escalonamentos).toEqual([]);
    expect(encontrado.comentarios).toEqual([]);
  });

  it('traz so os 5 comentarios mais recentes, desempatando pelo maior id', async () => {
    const piap = await novoPiap({});
    const comentar = (criadoEm: string, texto: string, pessoaId: number | null = autor.id) =>
      massa.comentario({
        entidadeTipo: 'PIAP',
        entidadeId: piap.id,
        pessoaId,
        texto,
        criadoEm: instante(criadoEm),
      });
    await comentar('2026-03-10 08:00:00', 'mais antigo');
    await comentar('2026-03-10 09:00:00', 'antigo');
    await comentar('2026-03-10 10:00:00', 'empate de menor id');
    await comentar('2026-03-10 10:00:00', 'empate de maior id', null);
    await comentar('2026-03-10 11:00:00', 'recente');
    await comentar('2026-03-10 12:00:00', 'mais recente');
    await comentar('2026-03-10 09:30:00', 'intermediario');

    const [encontrado] = await consulta.listar(TODOS);

    expect(encontrado.comentarios.map((comentario) => comentario.texto)).toEqual([
      'mais recente',
      'recente',
      'empate de maior id',
      'empate de menor id',
      'intermediario',
    ]);
    expect(encontrado.comentarios[0]).toMatchObject({
      nomeDoAutor: 'Ana Souza',
      criadoEm: instante('2026-03-10 12:00:00'),
    });
    expect(encontrado.comentarios[2].nomeDoAutor).toBeNull();
  });

  it('comentario de outra entidade com o mesmo id nao vaza para o PIAP', async () => {
    const piap = await novoPiap({});
    await massa.comentario({ entidadeTipo: 'REUNIAO', entidadeId: piap.id, texto: 'da reuniao' });
    await massa.comentario({ entidadeTipo: 'PLANO', entidadeId: piap.id, texto: 'do plano' });
    await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: piap.id, texto: 'do piap' });

    const [encontrado] = await consulta.listar(TODOS);

    expect(encontrado.comentarios.map((comentario) => comentario.texto)).toEqual(['do piap']);
  });

  it('cada PIAP recebe so os proprios escalonamentos e comentarios', async () => {
    const primeiro = await novoPiap({});
    const segundo = await novoPiap({});
    await massa.escalonamento({ piapId: segundo.id, nivelDestino: 'N4' });
    await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: primeiro.id, texto: 'do primeiro' });

    const encontrados = await consulta.listar(TODOS);

    expect(encontrados.map((piap) => piap.escalonamentos.length)).toEqual([0, 1]);
    expect(encontrados.map((piap) => piap.comentarios.map((c) => c.texto))).toEqual([
      ['do primeiro'],
      [],
    ]);
  });

  describe('filtros', () => {
    it('status compara com UPPER(status), e sublinhado nao e curinga', async () => {
      const minusculo = await novoPiap({ status: 'em_analise' });
      const maiusculo = await novoPiap({ status: 'EM_ANALISE' });
      await novoPiap({ status: 'EMXANALISE' });
      await novoPiap({ status: null });

      const encontrados = await consulta.listar({ ...TODOS, status: 'EM_ANALISE' });

      expect(encontrados.map((piap) => piap.id)).toEqual([minusculo.id, maiusculo.id]);
    });

    it('top3 verdadeiro e falso deixam de fora o top3 nulo, como top3 = TRUE/FALSE no SQL', async () => {
      const top3 = await novoPiap({ top3: true });
      const comum = await novoPiap({ top3: false });
      await novoPiap({ top3: null });

      expect((await consulta.listar({ ...TODOS, top3: true })).map((p) => p.id)).toEqual([top3.id]);
      expect((await consulta.listar({ ...TODOS, top3: false })).map((p) => p.id)).toEqual([
        comum.id,
      ]);
    });

    it('filtro combinado com cursor segue em ordem de id depois do ultimo visto', async () => {
      const piaps = [];
      for (let i = 0; i < 6; i += 1) {
        piaps.push(await novoPiap({ status: i % 2 === 0 ? 'ABERTO' : 'FECHADO', top3: i !== 4 }));
      }

      const encontrados = await consulta.listar({
        status: 'ABERTO',
        top3: true,
        cursor: Number(piaps[0].id),
        quantidade: 10,
      });

      expect(encontrados.map((piap) => piap.id)).toEqual([piaps[2].id]);
    });

    it('devolve no maximo a quantidade pedida', async () => {
      for (let i = 0; i < 4; i += 1) {
        await novoPiap({});
      }

      expect(await consulta.listar({ cursor: null, quantidade: 3 })).toHaveLength(3);
    });
  });

  describe('teto de comandos SQL', () => {
    async function piapCompleto(): Promise<void> {
      const piap = await novoPiap({ criadoPor: autor.id });
      await massa.escalonamento({ piapId: piap.id });
      await massa.escalonamento({ piapId: piap.id, nivelOrigem: 'N2', nivelDestino: 'N3' });
      for (let i = 0; i < 6; i += 1) {
        await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: piap.id, pessoaId: autor.id });
      }
    }

    const listarComMedicao = () =>
      contarComandosSql(banco.contexto, () =>
        new ListarPiapsUseCase(consulta, banco.contexto).execute({}),
      );

    it(`fica em ate ${TETO_DE_COMANDOS_SQL} comandos e o caso de uso informa o numero real`, async () => {
      await piapCompleto();

      const { resultado, consultasSql } = await listarComMedicao();

      expect(consultasSql).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
      expect(resultado.consultas_sql).toBe(consultasSql);
    });

    it('nao cresce com mais PIAPs na pagina', async () => {
      await piapCompleto();
      const comUm = await listarComMedicao();
      for (let i = 0; i < 12; i += 1) {
        await piapCompleto();
      }

      const comPaginaCheia = await listarComMedicao();

      expect(comPaginaCheia.resultado.total).toBe(12);
      expect(comPaginaCheia.consultasSql).toBe(comUm.consultasSql);
    });
  });
});
