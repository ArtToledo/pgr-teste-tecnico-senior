import { type Indicador } from './indicador';

export interface MetaCadastrada {
  readonly valor: string | null;
  readonly tipoPeriodo: string | null;
}

export interface MetaDoPeriodo {
  readonly meta: number;
  readonly tipoPeriodo: string;
}

export function resolverMetaDoPeriodo(
  _metaCadastrada: MetaCadastrada | null,
  _indicador: Indicador | null,
): MetaDoPeriodo {
  throw new Error('resolverMetaDoPeriodo ainda nao implementado');
}
