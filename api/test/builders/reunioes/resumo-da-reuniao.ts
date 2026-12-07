import { type DadosDoResumoDaReuniao, type MedicaoDaReuniao } from '@/modules/reunioes/application';
import { INDICADORES_DO_LEGADO } from '../massa-de-teste';
import { dadosDaReuniao } from './reuniao-da-listagem';

export type NomeDoIndicadorDoLegado = (typeof INDICADORES_DO_LEGADO)[number]['nome'];

export function indicadorDoLegado(nome: NomeDoIndicadorDoLegado): MedicaoDaReuniao['indicador'] {
  const indicador = INDICADORES_DO_LEGADO.find((candidato) => candidato.nome === nome);

  if (!indicador) {
    throw new Error(`Indicador do legado desconhecido: ${nome}`);
  }

  return { ...indicador };
}

export function medicaoDaReuniao(sobrescrever: Partial<MedicaoDaReuniao> = {}): MedicaoDaReuniao {
  return {
    id: 1n,
    indicadorId: 1,
    periodo: new Date('2026-03-10T00:00:00.000Z'),
    real: 3,
    acumulado: 3,
    overrideValor: null,
    origem: 'TELEMETRIA',
    indicador: indicadorDoLegado('Delay'),
    metaCadastrada: null,
    ...sobrescrever,
  };
}

export function dadosDoResumo(
  sobrescrever: Partial<DadosDoResumoDaReuniao> = {},
): DadosDoResumoDaReuniao {
  return {
    reuniao: dadosDaReuniao(),
    participantes: [],
    pilares: [],
    medicoes: [],
    planos: [],
    piaps: [],
    comentarios: [],
    ...sobrescrever,
  };
}
