import { interpretarDecimal } from './decimal-textual';
import { type Indicador } from './indicador';

export const TIPO_DE_PERIODO_PADRAO = 'DIA';

export interface MetaCadastrada {
  readonly valor: string | null;
  readonly tipoPeriodo: string | null;
}

export interface MetaDoPeriodo {
  readonly meta: number;
  readonly tipoPeriodo: string;
}

export function resolverMetaDoPeriodo(
  metaCadastrada: MetaCadastrada | null,
  indicador: Indicador | null,
): MetaDoPeriodo {
  const metaDoIndicador = indicador?.meta ?? 0;

  if (!metaCadastrada) {
    return { meta: metaDoIndicador, tipoPeriodo: TIPO_DE_PERIODO_PADRAO };
  }

  const tipoInformado = metaCadastrada.tipoPeriodo?.trim() ? metaCadastrada.tipoPeriodo : null;

  return {
    meta: interpretarDecimal(metaCadastrada.valor) ?? metaDoIndicador,
    tipoPeriodo: tipoInformado ?? TIPO_DE_PERIODO_PADRAO,
  };
}
