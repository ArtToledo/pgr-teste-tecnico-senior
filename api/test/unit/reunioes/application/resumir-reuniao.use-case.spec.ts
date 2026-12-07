import { type DadosDoResumoDaReuniao, ResumirReuniaoUseCase } from '@/modules/reunioes/application';
import { ErroDeReuniaoInexistente } from '@/modules/reunioes/domain';
import { dadosDaReuniao } from '@test/builders/reunioes/reuniao-da-listagem';
import {
  dadosDoResumo,
  indicadorDoLegado,
  medicaoDaReuniao,
} from '@test/builders/reunioes/resumo-da-reuniao';
import { MedidorFixo } from '@test/fakes';
import { ResumoDaReuniaoEmMemoria } from '@test/fakes/reunioes/resumo-da-reuniao-em-memoria';

const instante = (texto: string) => new Date(`${texto.replace(' ', 'T')}.000Z`);

function resumir(
  dados: DadosDoResumoDaReuniao,
  reuniaoIdInformado: unknown = String(dados.reuniao.id),
) {
  const casoDeUso = new ResumirReuniaoUseCase(
    new ResumoDaReuniaoEmMemoria([dados]),
    new MedidorFixo({ tempoMs: 9, consultasSql: 8 }),
  );

  return casoDeUso.execute(reuniaoIdInformado);
}

const resumoCompleto = dadosDoResumo({
  reuniao: dadosDaReuniao({
    id: 7n,
    plantaId: 2,
    planta: { nome: 'Planta Beta', codigo: 'BET' },
    nivel: 'N2',
    dataReuniao: instante('2026-03-11 00:00:00'),
    diaSemana: 'quarta-feira',
    inicio: instante('2026-03-11 14:05:09'),
    fim: instante('2026-03-11 14:30:00'),
    status: 'CONCLUIDA',
    campoTimerSegundos: 900,
    resumoTexto: 'Ritual de area.',
  }),
  participantes: [
    {
      pessoaId: 3,
      presente: true,
      papel: 'Facilitador',
      pessoa: { nome: 'Ana', email: 'ana@pgr.local', cargo: 'Supervisora' },
    },
    {
      pessoaId: 4,
      presente: false,
      papel: 'Participante',
      pessoa: { nome: 'Bruno', email: null, cargo: null },
    },
  ],
  pilares: [
    {
      pilarId: 1,
      timerSegundos: 120,
      observacao: 'Sem desvios.',
      pilar: { descricao: 'Segurança', ordem: 1 },
    },
    {
      pilarId: 2,
      timerSegundos: 300,
      observacao: 'Refugo alto.',
      pilar: { descricao: 'Qualidade', ordem: 2 },
    },
  ],
  medicoes: [
    medicaoDaReuniao({
      id: 50n,
      indicadorId: 1,
      periodo: instante('2026-03-11 00:00:00'),
      real: 6,
      acumulado: 5.5,
      overrideValor: '3,5',
      origem: 'MANUAL',
      indicador: indicadorDoLegado('Delay'),
      metaCadastrada: { valor: '7,5', tipoPeriodo: 'SEMANA' },
    }),
  ],
  planos: [
    {
      id: 30n,
      donoId: 3,
      dono: { nome: 'Ana', cargo: 'Supervisora' },
      descricao: 'Trocar sensor.',
      prazo: instante('2026-03-20 00:00:00'),
      status: 'EM_ANDAMENTO',
      semaforo: 'AMARELO',
      concluido: false,
      comentarios: [{ texto: 'Pedido aberto.', criadoEm: instante('2026-03-12 10:00:00') }],
    },
  ],
  piaps: [
    {
      id: 20n,
      criadoPor: 4,
      problema: 'Parada na envasadora.',
      impacto: 'Perda de 2h.',
      acaoImediata: 'Ajuste de guia.',
      top3: true,
      goAndSee: false,
      suporteSolicitado: true,
      status: 'ABERTO',
      criadoEm: instante('2026-03-11 14:20:00'),
      escalonamentos: [
        {
          id: 60n,
          nivelOrigem: 'N1',
          nivelDestino: 'N2',
          campoEscalonadoId: null,
          motivo: 'Sem peça.',
        },
        {
          id: 61n,
          nivelOrigem: 'N2',
          nivelDestino: 'N3',
          campoEscalonadoId: 60n,
          motivo: 'Sem verba.',
        },
      ],
    },
  ],
  comentarios: [
    { id: 90n, autor: 'Ana', texto: 'Boa reunião.', criadoEm: instante('2026-03-11 15:00:00') },
  ],
});

describe('ResumirReuniaoUseCase', () => {
  describe('montagem da resposta', () => {
    it('devolve todos os blocos do legado, na ordem dele, com os aditivos no fim', async () => {
      const resumo = await resumir(resumoCompleto);

      expect(resumo).toEqual({
        tempo_ms: 9,
        consultas_sql: 8,
        reuniao: {
          id: 7,
          planta_id: 2,
          planta: { nome: 'Planta Beta', codigo: 'BET' },
          nivel: 'N2',
          data_reuniao: '2026-03-11',
          dia_semana: 'quarta-feira',
          inicio: '2026-03-11 14:05:09',
          fim: '2026-03-11 14:30:00',
          status: 'CONCLUIDA',
          campo_timer_segundos: 900,
          resumo_texto: 'Ritual de area.',
        },
        tempo_total_pilares_segundos: 420,
        participantes: [
          {
            pessoa_id: 3,
            nome: 'Ana',
            email: 'ana@pgr.local',
            cargo: 'Supervisora',
            presente: true,
            papel: 'Facilitador',
          },
          {
            pessoa_id: 4,
            nome: 'Bruno',
            email: null,
            cargo: null,
            presente: false,
            papel: 'Participante',
          },
        ],
        pilares: [
          {
            pilar_id: 1,
            descricao: 'Segurança',
            ordem: 1,
            timer_segundos: 120,
            observacao: 'Sem desvios.',
          },
          {
            pilar_id: 2,
            descricao: 'Qualidade',
            ordem: 2,
            timer_segundos: 300,
            observacao: 'Refugo alto.',
          },
        ],
        indicadores: [
          {
            id: 50,
            indicador_id: 1,
            nome: 'Delay',
            unidade: '%',
            periodo: '2026-03-11',
            real: 6,
            acumulado: 5.5,
            override_valor: 3.5,
            valor_efetivo: 3.5,
            origem: 'MANUAL',
            semaforo: 'VERDE',
            meta: 7.5,
            tipo_periodo: 'SEMANA',
          },
        ],
        planos_acao: [
          {
            id: 30,
            dono: { id: 3, nome: 'Ana', cargo: 'Supervisora' },
            descricao: 'Trocar sensor.',
            prazo: '2026-03-20',
            status: 'EM_ANDAMENTO',
            semaforo: 'AMARELO',
            concluido: false,
            comentarios: [{ texto: 'Pedido aberto.', criado_em: '2026-03-12 10:00:00' }],
          },
        ],
        piaps: [
          {
            id: 20,
            criado_por_id: 4,
            problema: 'Parada na envasadora.',
            impacto: 'Perda de 2h.',
            acao_imediata: 'Ajuste de guia.',
            top3: true,
            go_and_see: false,
            suporte_solicitado: true,
            status: 'ABERTO',
            criado_em: '2026-03-11 14:20:00',
            escalonamentos: [
              {
                id: 60,
                nivel_origem: 'N1',
                nivel_destino: 'N2',
                campo_escalonado_id: null,
                motivo: 'Sem peça.',
              },
              {
                id: 61,
                nivel_origem: 'N2',
                nivel_destino: 'N3',
                campo_escalonado_id: 60,
                motivo: 'Sem verba.',
              },
            ],
          },
        ],
        comentarios: [
          { id: 90, autor: 'Ana', texto: 'Boa reunião.', criado_em: '2026-03-11 15:00:00' },
        ],
        presentes: 1,
        ausentes: 1,
        pilar_mais_demorado: 'Qualidade',
      });
    });

    it('a raiz e cada indicador seguem a ordem de campos do legado, com os aditivos depois', async () => {
      const resumo = await resumir(resumoCompleto);

      expect(Object.keys(resumo)).toEqual([
        'tempo_ms',
        'consultas_sql',
        'reuniao',
        'tempo_total_pilares_segundos',
        'participantes',
        'pilares',
        'indicadores',
        'planos_acao',
        'piaps',
        'comentarios',
        'presentes',
        'ausentes',
        'pilar_mais_demorado',
      ]);
      expect(Object.keys(resumo.indicadores[0])).toEqual([
        'id',
        'indicador_id',
        'nome',
        'unidade',
        'periodo',
        'real',
        'acumulado',
        'override_valor',
        'valor_efetivo',
        'origem',
        'semaforo',
        'meta',
        'tipo_periodo',
      ]);
    });

    it('escalonamento do PIAP sai sem criado_em, como no resumo do legado', async () => {
      const resumo = await resumir(resumoCompleto);

      expect(Object.keys(resumo.piaps[0].escalonamentos[0])).toEqual([
        'id',
        'nivel_origem',
        'nivel_destino',
        'campo_escalonado_id',
        'motivo',
      ]);
    });
  });

  describe('reuniao', () => {
    it('nulos viram os padroes do resumo do legado, que difere da listagem: status vazio, nao ABERTA', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          reuniao: dadosDaReuniao({
            plantaId: null,
            planta: null,
            diaSemana: null,
            inicio: null,
            fim: null,
            status: null,
            campoTimerSegundos: null,
            resumoTexto: null,
          }),
        }),
      );

      expect(resumo.reuniao).toMatchObject({
        planta_id: 0,
        planta: null,
        dia_semana: '',
        inicio: '',
        fim: '',
        status: '',
        campo_timer_segundos: 0,
        resumo_texto: '',
      });
    });
  });

  describe('participantes', () => {
    it('pessoa inexistente vira Desconhecido, papel nulo vira PARTICIPANTE e presenca nula conta como ausente', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          participantes: [{ pessoaId: 9, presente: null, papel: null, pessoa: null }],
        }),
      );

      expect(resumo.participantes).toEqual([
        {
          pessoa_id: 9,
          nome: 'Desconhecido',
          email: null,
          cargo: null,
          presente: false,
          papel: 'PARTICIPANTE',
        },
      ]);
      expect(resumo).toMatchObject({ presentes: 0, ausentes: 1 });
    });
  });

  describe('pilares', () => {
    it('pilar sem cadastro vira "Pilar" de ordem 0 e nulos viram 0 e texto vazio', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          pilares: [{ pilarId: 9, timerSegundos: null, observacao: null, pilar: null }],
        }),
      );

      expect(resumo.pilares).toEqual([
        { pilar_id: 9, descricao: 'Pilar', ordem: 0, timer_segundos: 0, observacao: '' },
      ]);
      expect(resumo).toMatchObject({
        tempo_total_pilares_segundos: 0,
        pilar_mais_demorado: 'Pilar',
      });
    });

    it('no empate de tempo, o pilar mais demorado e o primeiro da lista', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          pilares: [
            {
              pilarId: 1,
              timerSegundos: 200,
              observacao: null,
              pilar: { descricao: 'Segurança', ordem: 1 },
            },
            {
              pilarId: 2,
              timerSegundos: 200,
              observacao: null,
              pilar: { descricao: 'Qualidade', ordem: 2 },
            },
          ],
        }),
      );

      expect(resumo.pilar_mais_demorado).toBe('Segurança');
    });

    it('sem pilares, pilar_mais_demorado e texto vazio', async () => {
      const resumo = await resumir(dadosDoResumo());

      expect(resumo).toMatchObject({ tempo_total_pilares_segundos: 0, pilar_mais_demorado: '' });
    });
  });

  describe('indicadores', () => {
    const semaforoDoOee = async (valor: number) => {
      const resumo = await resumir(
        dadosDoResumo({
          medicoes: [
            medicaoDaReuniao({ indicadorId: 4, real: valor, indicador: indicadorDoLegado('OEE') }),
          ],
        }),
      );
      return resumo.indicadores[0].semaforo;
    };

    it('OEE entre o limite amarelo e o verde sai AMARELO (o legado devolvia VERDE no resumo)', async () => {
      expect(await semaforoDoOee(80)).toBe('AMARELO');
    });

    it('OEE no limite verde sai VERDE e logo abaixo do amarelo sai VERMELHO', async () => {
      expect(await semaforoDoOee(85)).toBe('VERDE');
      expect(await semaforoDoOee(75)).toBe('AMARELO');
      expect(await semaforoDoOee(74.99)).toBe('VERMELHO');
    });

    it('nos demais indicadores menor e melhor', async () => {
      const semaforoDoDelay = async (real: number) =>
        (await resumir(dadosDoResumo({ medicoes: [medicaoDaReuniao({ real })] }))).indicadores[0]
          .semaforo;

      expect(await semaforoDoDelay(4)).toBe('VERDE');
      expect(await semaforoDoDelay(8)).toBe('AMARELO');
      expect(await semaforoDoDelay(8.01)).toBe('VERMELHO');
    });

    it('override que nao e numero e ignorado e o valor efetivo e o real', async () => {
      const resumo = await resumir(
        dadosDoResumo({ medicoes: [medicaoDaReuniao({ real: 9, overrideValor: 'n/a' })] }),
      );

      expect(resumo.indicadores[0]).toMatchObject({
        override_valor: null,
        valor_efetivo: 9,
        semaforo: 'VERMELHO',
      });
    });

    it('sem meta cadastrada, usa a meta do indicador e o periodo DIA', async () => {
      const resumo = await resumir(dadosDoResumo({ medicoes: [medicaoDaReuniao()] }));

      expect(resumo.indicadores[0]).toMatchObject({ meta: 8, tipo_periodo: 'DIA' });
    });

    it('indicador inexistente vira KPI em %, VERDE e meta 0, e nulos viram 0 e SISTEMA', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          medicoes: [
            medicaoDaReuniao({
              indicadorId: null,
              indicador: null,
              periodo: null,
              real: null,
              acumulado: null,
              origem: null,
            }),
          ],
        }),
      );

      expect(resumo.indicadores[0]).toMatchObject({
        indicador_id: 0,
        nome: 'KPI',
        unidade: '%',
        periodo: '',
        real: 0,
        acumulado: 0,
        valor_efetivo: 0,
        origem: 'SISTEMA',
        semaforo: 'VERDE',
        meta: 0,
        tipo_periodo: 'DIA',
      });
    });
  });

  describe('planos de acao', () => {
    it('sem dono cadastrado o dono e nulo, e nulos viram texto vazio e nao concluido', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          planos: [
            {
              id: 1n,
              donoId: null,
              dono: null,
              descricao: null,
              prazo: null,
              status: null,
              semaforo: null,
              concluido: null,
              comentarios: [{ texto: null, criadoEm: null }],
            },
          ],
        }),
      );

      expect(resumo.planos_acao).toEqual([
        {
          id: 1,
          dono: null,
          descricao: '',
          prazo: '',
          status: '',
          semaforo: '',
          concluido: false,
          comentarios: [{ texto: null, criado_em: '' }],
        },
      ]);
    });
  });

  describe('piaps', () => {
    it('autor nulo vira 0, marcacoes nulas viram false e escalonamento com nulos vira texto vazio', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          piaps: [
            {
              id: 1n,
              criadoPor: null,
              problema: null,
              impacto: null,
              acaoImediata: null,
              top3: null,
              goAndSee: null,
              suporteSolicitado: null,
              status: null,
              criadoEm: null,
              escalonamentos: [
                {
                  id: 2n,
                  nivelOrigem: null,
                  nivelDestino: null,
                  campoEscalonadoId: null,
                  motivo: null,
                },
              ],
            },
          ],
        }),
      );

      expect(resumo.piaps).toEqual([
        {
          id: 1,
          criado_por_id: 0,
          problema: null,
          impacto: null,
          acao_imediata: null,
          top3: false,
          go_and_see: false,
          suporte_solicitado: false,
          status: null,
          criado_em: '',
          escalonamentos: [
            { id: 2, nivel_origem: '', nivel_destino: '', campo_escalonado_id: null, motivo: '' },
          ],
        },
      ]);
    });
  });

  describe('comentarios da reuniao', () => {
    it('autor desconhecido vira N/A', async () => {
      const resumo = await resumir(
        dadosDoResumo({
          comentarios: [{ id: 1n, autor: null, texto: 'Sem autor.', criadoEm: null }],
        }),
      );

      expect(resumo.comentarios).toEqual([
        { id: 1, autor: 'N/A', texto: 'Sem autor.', criado_em: '' },
      ]);
    });
  });

  describe('erros', () => {
    it.each(['abc', '-1', '1.5', ' ', ''])(
      'id %p e recusado com 400 e so a mensagem do legado',
      async (id) => {
        const erro: unknown = await resumir(dadosDoResumo(), id).catch((falha: unknown) => falha);

        expect(erro).toMatchObject({
          httpStatus: 400,
          message: 'ID de reunião inválido',
          detalhes: {},
        });
      },
    );

    it('aceita o id com espacos em volta, como o legado', async () => {
      const resumo = await resumir(dadosDoResumo({ reuniao: dadosDaReuniao({ id: 5n }) }), ' 5 ');

      expect(resumo.reuniao.id).toBe(5);
    });

    it('reuniao inexistente vira 404 "Reunião não encontrada"', async () => {
      const erro: unknown = await resumir(dadosDoResumo(), '999').catch((falha: unknown) => falha);

      expect(erro).toBeInstanceOf(ErroDeReuniaoInexistente);
      expect(erro).toMatchObject({
        httpStatus: 404,
        message: 'Reunião não encontrada',
        detalhes: {},
      });
    });
  });
});
