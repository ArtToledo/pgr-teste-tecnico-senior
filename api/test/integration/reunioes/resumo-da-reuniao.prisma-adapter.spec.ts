import { ResumoDaReuniaoPrisma } from '@/modules/reunioes/infrastructure';
import { dia, instante, MassaDeTeste } from '@test/builders';
import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';

const TETO_DE_COMANDOS_SQL = 8;

describe('ResumoDaReuniaoPrisma', () => {
  let banco: BancoDeTeste;
  let massa: MassaDeTeste;
  let resumo: ResumoDaReuniaoPrisma;

  beforeAll(() => {
    banco = abrirBancoDeTeste();
    resumo = new ResumoDaReuniaoPrisma(banco.prisma);
  });

  beforeEach(async () => {
    await limparBanco(banco.prisma);
    massa = new MassaDeTeste(banco.prisma);
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  it('reuniao inexistente devolve nulo com um unico comando', async () => {
    const { resultado, consultasSql } = await contarComandosSql(banco.contexto, () =>
      resumo.buscar(999),
    );

    expect(resultado).toBeNull();
    expect(consultasSql).toBe(1);
  });

  it('devolve a reuniao com a planta e listas vazias quando nao ha nada ligado a ela', async () => {
    const planta = await massa.planta({ nome: 'Planta Alfa', codigo: 'ALF' });
    const reuniao = await massa.reuniao({ plantaId: planta.id, nivel: 'N2', status: null });

    expect(await resumo.buscar(Number(reuniao.id))).toEqual({
      reuniao: {
        id: reuniao.id,
        plantaId: planta.id,
        planta: { nome: 'Planta Alfa', codigo: 'ALF' },
        nivel: 'N2',
        dataReuniao: reuniao.dataReuniao,
        diaSemana: reuniao.diaSemana,
        inicio: reuniao.inicio,
        fim: reuniao.fim,
        status: null,
        campoTimerSegundos: reuniao.campoTimerSegundos,
        resumoTexto: reuniao.resumoTexto,
      },
      participantes: [],
      pilares: [],
      medicoes: [],
      planos: [],
      piaps: [],
      comentarios: [],
    });
  });

  it('participantes saem com a pessoa, ordenados por pessoa_id', async () => {
    const planta = await massa.planta();
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    const bruno = await massa.pessoa({ nome: 'Bruno', email: null, cargo: null });
    const ana = await massa.pessoa({ nome: 'Ana', email: 'ana@pgr.local', cargo: 'Supervisora' });
    await massa.presenca({ reuniaoId: reuniao.id, pessoaId: ana.id, papel: 'Facilitador' });
    await massa.presenca({
      reuniaoId: reuniao.id,
      pessoaId: bruno.id,
      presente: null,
      papel: null,
    });
    const outra = await massa.reuniao({ plantaId: planta.id });
    await massa.presenca({ reuniaoId: outra.id, pessoaId: ana.id });

    const dados = await resumo.buscar(Number(reuniao.id));

    expect(dados?.participantes).toEqual([
      {
        pessoaId: bruno.id,
        presente: null,
        papel: null,
        pessoa: { nome: 'Bruno', email: null, cargo: null },
      },
      {
        pessoaId: ana.id,
        presente: true,
        papel: 'Facilitador',
        pessoa: { nome: 'Ana', email: 'ana@pgr.local', cargo: 'Supervisora' },
      },
    ]);
  });

  it('pilares saem com a descricao e a ordem cadastradas, ordenados por pilar_id', async () => {
    await massa.pilaresDoLegado();
    const planta = await massa.planta();
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    await massa.pilarDaReuniao({ reuniaoId: reuniao.id, pilarId: 3, timerSegundos: 300 });
    await massa.pilarDaReuniao({
      reuniaoId: reuniao.id,
      pilarId: 1,
      timerSegundos: null,
      observacao: null,
    });

    const dados = await resumo.buscar(Number(reuniao.id));

    expect(dados?.pilares).toEqual([
      {
        pilarId: 1,
        timerSegundos: null,
        observacao: null,
        pilar: { descricao: 'Segurança', ordem: 1 },
      },
      {
        pilarId: 3,
        timerSegundos: 300,
        observacao: 'Pauta revisada.',
        pilar: { descricao: 'Entrega', ordem: 3 },
      },
    ]);
  });

  describe('medicoes', () => {
    it('saem com o indicador e a meta de menor id da planta da reuniao para o indicador e o dia', async () => {
      await massa.indicadoresDoLegado();
      const planta = await massa.planta();
      const outraPlanta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      const oee = await massa.medicao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        indicadorId: 4,
        real: 80,
        acumulado: 81.5,
        overrideValor: '82,5',
        origem: 'MANUAL',
      });
      const delay = await massa.medicao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        indicadorId: 1,
      });
      await massa.meta({ plantaId: outraPlanta.id, indicadorId: 4, valor: '70' });
      await massa.meta({
        plantaId: planta.id,
        indicadorId: 4,
        periodo: dia('2026-03-11'),
        valor: '71',
      });
      await massa.meta({
        plantaId: planta.id,
        indicadorId: 4,
        valor: '83,5',
        tipoPeriodo: 'SEMANA',
      });
      await massa.meta({ plantaId: planta.id, indicadorId: 4, valor: '99', tipoPeriodo: 'MES' });
      const outra = await massa.reuniao({ plantaId: planta.id });
      await massa.medicao({ plantaId: planta.id, reuniaoId: outra.id, indicadorId: 1 });

      const dados = await resumo.buscar(Number(reuniao.id));

      expect(dados?.medicoes).toEqual([
        {
          id: oee.id,
          indicadorId: 4,
          periodo: dia(),
          real: 80,
          acumulado: 81.5,
          overrideValor: '82,5',
          origem: 'MANUAL',
          indicador: {
            id: 4,
            nome: 'OEE',
            unidade: '%',
            meta: 85,
            limiteVerde: 85,
            limiteAmarelo: 75,
          },
          metaCadastrada: { valor: '83,5', tipoPeriodo: 'SEMANA' },
        },
        {
          id: delay.id,
          indicadorId: 1,
          periodo: dia(),
          real: 3,
          acumulado: 3,
          overrideValor: null,
          origem: 'TELEMETRIA',
          indicador: {
            id: 1,
            nome: 'Delay',
            unidade: '%',
            meta: 8,
            limiteVerde: 4,
            limiteAmarelo: 8,
          },
          metaCadastrada: null,
        },
      ]);
    });

    it('medicao sem periodo nao procura meta e medicao sem indicador vem sem indicador', async () => {
      const planta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      const indicador = await massa.indicador();
      await massa.meta({ plantaId: planta.id, indicadorId: indicador.id });
      const semPeriodo = await massa.medicao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        indicadorId: indicador.id,
        periodo: null,
      });
      const semIndicador = await massa.medicao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        indicadorId: null,
      });

      const dados = await resumo.buscar(Number(reuniao.id));

      expect(dados?.medicoes).toEqual([
        expect.objectContaining({
          id: semPeriodo.id,
          periodo: null,
          indicador: expect.objectContaining({ id: indicador.id }) as unknown,
          metaCadastrada: null,
        }),
        expect.objectContaining({
          id: semIndicador.id,
          indicadorId: null,
          indicador: null,
          metaCadastrada: null,
        }),
      ]);
    });
  });

  describe('planos de acao', () => {
    it('saem com o dono e so os comentarios do tipo PLANO de cada plano, ordenados por id', async () => {
      const planta = await massa.planta();
      const ana = await massa.pessoa({ nome: 'Ana', cargo: 'Supervisora' });
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      const comDono = await massa.planoDeAcao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        donoId: ana.id,
      });
      const semDono = await massa.planoDeAcao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        donoId: null,
        descricao: null,
        prazo: null,
        status: null,
        semaforo: null,
        concluido: null,
      });
      const segundo = await massa.comentario({
        entidadeTipo: 'PLANO',
        entidadeId: comDono.id,
        texto: 'Segundo.',
        criadoEm: instante('2026-03-10 08:00:00'),
      });
      const primeiro = await massa.comentario({
        entidadeTipo: 'PLANO',
        entidadeId: comDono.id,
        texto: 'Primeiro, mais recente.',
        criadoEm: instante('2026-03-11 08:00:00'),
      });
      await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: comDono.id });
      await massa.comentario({ entidadeTipo: 'REUNIAO', entidadeId: comDono.id });

      const dados = await resumo.buscar(Number(reuniao.id));

      expect(segundo.id < primeiro.id).toBe(true);
      expect(dados?.planos).toEqual([
        {
          id: comDono.id,
          dono: { id: ana.id, nome: 'Ana', cargo: 'Supervisora' },
          descricao: comDono.descricao,
          prazo: dia(),
          status: 'EM_ANDAMENTO',
          semaforo: 'VERDE',
          concluido: false,
          comentarios: [
            { texto: 'Segundo.', criadoEm: instante('2026-03-10 08:00:00') },
            { texto: 'Primeiro, mais recente.', criadoEm: instante('2026-03-11 08:00:00') },
          ],
        },
        {
          id: semDono.id,
          dono: null,
          descricao: null,
          prazo: null,
          status: null,
          semaforo: null,
          concluido: null,
          comentarios: [],
        },
      ]);
    });
  });

  describe('piaps', () => {
    it('saem com os escalonamentos de cada um, ordenados por id', async () => {
      const planta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      const autor = await massa.pessoa();
      const piap = await massa.piap({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        criadoPor: autor.id,
        top3: true,
      });
      const semEscalonamento = await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id });
      const primeiro = await massa.escalonamento({ piapId: piap.id });
      const segundo = await massa.escalonamento({
        piapId: piap.id,
        nivelOrigem: 'N2',
        nivelDestino: 'N3',
        campoEscalonadoId: primeiro.id,
        motivo: null,
      });
      const outra = await massa.reuniao({ plantaId: planta.id });
      await massa.piap({ plantaId: planta.id, reuniaoId: outra.id });

      const dados = await resumo.buscar(Number(reuniao.id));

      expect(dados?.piaps).toEqual([
        {
          id: piap.id,
          criadoPor: autor.id,
          problema: piap.problema,
          impacto: piap.impacto,
          acaoImediata: piap.acaoImediata,
          top3: true,
          goAndSee: false,
          suporteSolicitado: false,
          status: 'ABERTO',
          criadoEm: piap.criadoEm,
          escalonamentos: [
            {
              id: primeiro.id,
              nivelOrigem: 'N1',
              nivelDestino: 'N2',
              campoEscalonadoId: null,
              motivo: primeiro.motivo,
            },
            {
              id: segundo.id,
              nivelOrigem: 'N2',
              nivelDestino: 'N3',
              campoEscalonadoId: primeiro.id,
              motivo: null,
            },
          ],
        },
        expect.objectContaining({ id: semEscalonamento.id, escalonamentos: [] }),
      ]);
    });
  });

  it('comentarios da reuniao sao so os do tipo REUNIAO dela, com o nome do autor, ordenados por id', async () => {
    const planta = await massa.planta();
    const ana = await massa.pessoa({ nome: 'Ana' });
    const reuniao = await massa.reuniao({ plantaId: planta.id });
    const outra = await massa.reuniao({ plantaId: planta.id });
    const comAutor = await massa.comentario({
      entidadeTipo: 'REUNIAO',
      entidadeId: reuniao.id,
      pessoaId: ana.id,
    });
    const semAutor = await massa.comentario({ entidadeTipo: 'REUNIAO', entidadeId: reuniao.id });
    await massa.comentario({ entidadeTipo: 'REUNIAO', entidadeId: outra.id });
    await massa.comentario({ entidadeTipo: 'PIAP', entidadeId: reuniao.id });

    const dados = await resumo.buscar(Number(reuniao.id));

    expect(dados?.comentarios).toEqual([
      { id: comAutor.id, autor: 'Ana', texto: comAutor.texto, criadoEm: comAutor.criadoEm },
      { id: semAutor.id, autor: null, texto: semAutor.texto, criadoEm: semAutor.criadoEm },
    ]);
  });

  describe('orcamento de comandos SQL', () => {
    async function semearReuniao(itensPorBloco: number): Promise<number> {
      const planta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      for (let i = 0; i < itensPorBloco; i += 1) {
        const pessoa = await massa.pessoa();
        const pilar = await massa.pilar();
        const indicador = await massa.indicador();
        await massa.presenca({ reuniaoId: reuniao.id, pessoaId: pessoa.id });
        await massa.pilarDaReuniao({ reuniaoId: reuniao.id, pilarId: pilar.id });
        await massa.meta({ plantaId: planta.id, indicadorId: indicador.id });
        await massa.medicao({
          plantaId: planta.id,
          reuniaoId: reuniao.id,
          indicadorId: indicador.id,
        });
        const plano = await massa.planoDeAcao({
          plantaId: planta.id,
          reuniaoId: reuniao.id,
          donoId: pessoa.id,
        });
        await massa.comentario({
          entidadeTipo: 'PLANO',
          entidadeId: plano.id,
          pessoaId: pessoa.id,
        });
        const piap = await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id });
        await massa.escalonamento({ piapId: piap.id });
        await massa.comentario({
          entidadeTipo: 'REUNIAO',
          entidadeId: reuniao.id,
          pessoaId: pessoa.id,
        });
      }
      return Number(reuniao.id);
    }

    const medir = async (reuniaoId: number) =>
      (await contarComandosSql(banco.contexto, () => resumo.buscar(reuniaoId))).consultasSql;

    it(`fica dentro do teto de ${TETO_DE_COMANDOS_SQL} comandos e nao cresce com o tamanho da reuniao`, async () => {
      const pequena = await semearReuniao(1);
      const grande = await semearReuniao(8);

      const comandosDaPequena = await medir(pequena);
      const comandosDaGrande = await medir(grande);

      expect(comandosDaGrande).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
      expect(comandosDaGrande).toBe(comandosDaPequena);
    });

    it('reuniao sem PIAP nao busca escalonamentos: exatamente um comando a menos que com PIAP', async () => {
      const comPiap = await semearReuniao(1);
      const planta = await massa.planta();
      const semPiap = Number((await massa.reuniao({ plantaId: planta.id })).id);

      expect(await medir(semPiap)).toBe((await medir(comPiap)) - 1);
    });
  });
});
