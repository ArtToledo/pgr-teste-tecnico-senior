import {
  type CodigoDoNivel,
  type Presenca,
  type SituacaoDoPlano,
  type Turno,
} from '@/modules/reunioes/domain';
import { type Contado } from './contagem-agrupada';
import { type DadosDaReuniao } from './dados-da-reuniao';

export interface FiltroDaListagemDeReunioes {
  readonly plantaId: number | null;
  readonly nivel: CodigoDoNivel | null;
  readonly turno: Turno | null;
  readonly aposId: number | null;
  readonly quantidade: number;
}

export interface MarcacaoDoPiap {
  readonly top3: boolean | null;
}

export interface ReuniaoDaListagem extends DadosDaReuniao {
  readonly presencas: readonly Contado<Presenca>[];
  readonly piaps: readonly Contado<MarcacaoDoPiap>[];
  readonly planos: readonly Contado<SituacaoDoPlano>[];
}

export interface ListagemDeReunioesPort {
  listar(filtro: FiltroDaListagemDeReunioes): Promise<readonly ReuniaoDaListagem[]>;
}

export const LISTAGEM_DE_REUNIOES = Symbol('ListagemDeReunioes');
