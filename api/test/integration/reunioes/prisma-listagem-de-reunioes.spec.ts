import {
  type FiltroDaListagemDeReunioes,
  type ReuniaoDaListagem,
} from '@/modules/reunioes/application';
import { Turno } from '@/modules/reunioes/domain';
import { PrismaListagemDeReunioes } from '@/modules/reunioes/infrastructure/prisma-listagem-de-reunioes.adapter';
import { DIA_PADRAO, dia, instante, MassaDeTeste } from '@test/builders';
import {
  abrirBancoDeTeste,
  type BancoDeTeste,
  contarComandosSql,
  fecharBancoDeTeste,
  limparBanco,
} from '../support/banco';

const TETO_DE_COMANDOS_SQL = 6;

const semFiltro: FiltroDaListagemDeReunioes = {
  plantaId: null,
  nivel: null,
  turno: null,
  aposId: null,
  quantidade: 13,
};

const ids = (reunioes: readonly ReuniaoDaListagem[]) => reunioes.map((reuniao) => reuniao.id);
const as = (hora: string) => instante(`${DIA_PADRAO} ${hora}`);

describe('PrismaListagemDeReunioes', () => {
  let banco: BancoDeTeste;
  let massa: MassaDeTeste;
  let listagem: PrismaListagemDeReunioes;

  beforeAll(() => {
    banco = abrirBancoDeTeste();
    listagem = new PrismaListagemDeReunioes(banco.prisma);
  });

  beforeEach(async () => {
    await limparBanco(banco.prisma);
    massa = new MassaDeTeste(banco.prisma);
  });

  afterAll(async () => {
    await fecharBancoDeTeste(banco);
  });

  describe('dados da reuniao', () => {
    it('devolve as colunas da reuniao com a planta, em ordem de id', async () => {
      const planta = await massa.planta({ nome: 'Planta Alfa', codigo: 'ALF' });
      const primeira = await massa.reuniao({
        plantaId: planta.id,
        nivel: 'N2',
        dataReuniao: dia('2026-03-11'),
        diaSemana: 'quarta-feira',
        inicio: instante('2026-03-11 14:05:09'),
        fim: instante('2026-03-11 14:30:00'),
        status: 'CONCLUIDA',
        campoTimerSegundos: 1000,
        resumoTexto: 'Ritual de area.',
      });
      const segunda = await massa.reuniao({ plantaId: planta.id });

      const reunioes = await listagem.listar(semFiltro);

      expect(ids(reunioes)).toEqual([primeira.id, segunda.id]);
      expect(reunioes[0]).toEqual({
        id: primeira.id,
        plantaId: planta.id,
        planta: { nome: 'Planta Alfa', codigo: 'ALF' },
        nivel: 'N2',
        dataReuniao: dia('2026-03-11'),
        diaSemana: 'quarta-feira',
        inicio: instante('2026-03-11 14:05:09'),
        fim: instante('2026-03-11 14:30:00'),
        status: 'CONCLUIDA',
        campoTimerSegundos: 1000,
        resumoTexto: 'Ritual de area.',
        presencas: [],
        piaps: [],
        planos: [],
      });
    });

    it('reuniao sem planta vem com planta nula e colunas opcionais nulas', async () => {
      await massa.reuniao({
        plantaId: null,
        diaSemana: null,
        inicio: null,
        fim: null,
        status: null,
        campoTimerSegundos: null,
        resumoTexto: null,
      });

      const [reuniao] = await listagem.listar(semFiltro);

      expect(reuniao).toMatchObject({
        plantaId: null,
        planta: null,
        diaSemana: null,
        inicio: null,
        fim: null,
        status: null,
        campoTimerSegundos: null,
        resumoTexto: null,
      });
    });
  });

  describe('contagens agrupadas pelo banco', () => {
    it('conta presencas, piaps e planos por combinacao, separados por reuniao', async () => {
      const planta = await massa.planta();
      const reuniao = await massa.reuniao({ plantaId: planta.id });
      const outra = await massa.reuniao({ plantaId: planta.id });
      const pessoas = await Promise.all([1, 2, 3, 4].map(() => massa.pessoa()));
      await massa.presenca({
        reuniaoId: reuniao.id,
        pessoaId: pessoas[0].id,
        papel: 'Facilitador',
      });
      await massa.presenca({ reuniaoId: reuniao.id, pessoaId: pessoas[1].id });
      await massa.presenca({ reuniaoId: reuniao.id, pessoaId: pessoas[2].id });
      await massa.presenca({ reuniaoId: reuniao.id, pessoaId: pessoas[3].id, presente: null });
      await massa.presenca({ reuniaoId: outra.id, pessoaId: pessoas[0].id, presente: false });
      await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id, top3: true });
      await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id, top3: true });
      await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id, top3: null });
      await massa.planoDeAcao({ plantaId: planta.id, reuniaoId: reuniao.id, semaforo: 'VERMELHO' });
      await massa.planoDeAcao({ plantaId: planta.id, reuniaoId: reuniao.id, semaforo: 'VERMELHO' });
      await massa.planoDeAcao({
        plantaId: planta.id,
        reuniaoId: reuniao.id,
        status: 'CONCLUIDO',
        concluido: null,
      });

      const [primeira, segunda] = await listagem.listar(semFiltro);

      expect(primeira.presencas).toHaveLength(3);
      expect(primeira.presencas).toEqual(
        expect.arrayContaining([
          { presente: true, papel: 'Facilitador', quantidade: 1 },
          { presente: true, papel: 'Participante', quantidade: 2 },
          { presente: null, papel: 'Participante', quantidade: 1 },
        ]),
      );
      expect(primeira.piaps).toHaveLength(2);
      expect(primeira.piaps).toEqual(
        expect.arrayContaining([
          { top3: true, quantidade: 2 },
          { top3: null, quantidade: 1 },
        ]),
      );
      expect(primeira.planos).toHaveLength(2);
      expect(primeira.planos).toEqual(
        expect.arrayContaining([
          { concluido: false, status: 'EM_ANDAMENTO', semaforo: 'VERMELHO', quantidade: 2 },
          { concluido: null, status: 'CONCLUIDO', semaforo: 'VERDE', quantidade: 1 },
        ]),
      );
      expect(segunda).toMatchObject({
        presencas: [{ presente: false, papel: 'Participante', quantidade: 1 }],
        piaps: [],
        planos: [],
      });
    });
  });

  describe('filtros', () => {
    it('filtra por planta e por nivel', async () => {
      const alfa = await massa.planta();
      const beta = await massa.planta();
      const alvo = await massa.reuniao({ plantaId: alfa.id, nivel: 'N3' });
      await massa.reuniao({ plantaId: alfa.id, nivel: 'N1' });
      await massa.reuniao({ plantaId: beta.id, nivel: 'N3' });

      const reunioes = await listagem.listar({ ...semFiltro, plantaId: alfa.id, nivel: 'N3' });

      expect(ids(reunioes)).toEqual([alvo.id]);
    });

    it('plantaId acima do maior INT4 devolve lista vazia em vez de estourar, como o legado', async () => {
      const planta = await massa.planta();
      await massa.reuniao({ plantaId: planta.id });

      expect(await listagem.listar({ ...semFiltro, plantaId: 99_999_999_999 })).toEqual([]);
    });

    it('turno MANHA vai das 06:00 inclusive as 14:00 exclusive', async () => {
      const planta = await massa.planta();
      const criar = (hora: string) => massa.reuniao({ plantaId: planta.id, inicio: as(hora) });
      await criar('05:59:59');
      const seis = await criar('06:00:00');
      const quaseDuas = await criar('13:59:59');
      await criar('14:00:00');

      const reunioes = await listagem.listar({ ...semFiltro, turno: Turno.MANHA });

      expect(ids(reunioes)).toEqual([seis.id, quaseDuas.id]);
    });

    it('turno NOITE atravessa a meia-noite: 22:00 em diante e antes das 06:00', async () => {
      const planta = await massa.planta();
      const criar = (hora: string) => massa.reuniao({ plantaId: planta.id, inicio: as(hora) });
      await criar('21:59:59');
      const dezDaNoite = await criar('22:00:00');
      const madrugada = await criar('05:59:59');
      await criar('06:00:00');

      const reunioes = await listagem.listar({ ...semFiltro, turno: Turno.NOITE });

      expect(ids(reunioes)).toEqual([dezDaNoite.id, madrugada.id]);
    });

    it('reuniao sem inicio nao entra em turno nenhum', async () => {
      const planta = await massa.planta();
      await massa.reuniao({ plantaId: planta.id, inicio: null });

      for (const turno of [Turno.MANHA, Turno.TARDE, Turno.NOITE]) {
        expect(await listagem.listar({ ...semFiltro, turno })).toEqual([]);
      }
    });

    it('comeca depois do cursor e traz no maximo a quantidade pedida', async () => {
      const planta = await massa.planta();
      const criadas = [];
      for (let i = 0; i < 5; i += 1) {
        criadas.push(await massa.reuniao({ plantaId: planta.id }));
      }

      const reunioes = await listagem.listar({
        ...semFiltro,
        aposId: Number(criadas[1].id),
        quantidade: 2,
      });

      expect(ids(reunioes)).toEqual([criadas[2].id, criadas[3].id]);
    });
  });

  describe('orcamento de comandos SQL', () => {
    async function semearReunioes(quantidade: number): Promise<void> {
      const planta = await massa.planta();
      const pessoa = await massa.pessoa();
      for (let i = 0; i < quantidade; i += 1) {
        const reuniao = await massa.reuniao({ plantaId: planta.id });
        await massa.presenca({ reuniaoId: reuniao.id, pessoaId: pessoa.id });
        await massa.piap({ plantaId: planta.id, reuniaoId: reuniao.id });
        await massa.planoDeAcao({ plantaId: planta.id, reuniaoId: reuniao.id });
      }
    }

    const medir = async () =>
      (await contarComandosSql(banco.contexto, () => listagem.listar(semFiltro))).consultasSql;

    it(`uma pagina cheia fica dentro do teto de ${TETO_DE_COMANDOS_SQL} comandos e nao cresce com mais reunioes`, async () => {
      await semearReunioes(2);
      const comDuas = await medir();

      await limparBanco(banco.prisma);
      massa = new MassaDeTeste(banco.prisma);
      await semearReunioes(13);
      const comPaginaCheia = await medir();

      expect(comPaginaCheia).toBeLessThanOrEqual(TETO_DE_COMANDOS_SQL);
      expect(comPaginaCheia).toBe(comDuas);
    });

    it('pagina vazia custa um unico comando', async () => {
      expect(await medir()).toBe(1);
    });
  });
});
