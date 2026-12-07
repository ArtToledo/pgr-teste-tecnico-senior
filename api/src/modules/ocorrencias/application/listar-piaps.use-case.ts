import { Inject, Injectable } from '@nestjs/common';
import {
  type ConsultaPaginada,
  ErroDeParametroInvalido,
  lerPaginacao,
  lerTextoInformado,
  linhasABuscar,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
  montarPagina,
  type RespostaPaginada,
  respostaPaginada,
} from '@/shared/application';
import { CONSULTA_DE_PIAPS, type ConsultaDePiapsPort } from './consulta-de-piaps.port';
import { apresentarPiap, type PiapApresentado } from './piap.presenter';

export const LIMITE_PADRAO_DE_PIAPS = 12;

const STATUS_ACEITO = /^[A-Z0-9_]+$/;
const TOP3_SIM = ['true', '1', 'sim'];
const TOP3_NAO = ['false', '0', 'nao'];

export interface ParametrosDaListagemDePiaps extends ConsultaPaginada {
  readonly status?: unknown;
  readonly top3?: unknown;
}

@Injectable()
export class ListarPiapsUseCase {
  constructor(
    @Inject(CONSULTA_DE_PIAPS) private readonly consulta: ConsultaDePiapsPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  async execute(
    parametros: ParametrosDaListagemDePiaps,
  ): Promise<RespostaPaginada<PiapApresentado>> {
    const status = lerFiltroDeStatus(parametros.status);
    const top3 = lerFiltroDeTop3(parametros.top3);
    const paginacao = lerPaginacao(parametros, LIMITE_PADRAO_DE_PIAPS);

    const piaps = await this.consulta.listar({
      status,
      top3,
      cursor: paginacao.cursor,
      quantidade: linhasABuscar(paginacao),
    });
    const pagina = montarPagina(piaps, paginacao, (piap) => Number(piap.id));

    return respostaPaginada(
      { ...pagina, itens: pagina.itens.map(apresentarPiap) },
      this.medidor.medir(),
    );
  }
}

function lerFiltroDeStatus(valor: unknown): string | undefined {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return undefined;
  }

  const status = texto.trim().toUpperCase();

  if (!STATUS_ACEITO.test(status)) {
    throw new ErroDeParametroInvalido('Filtro de status inválido');
  }

  return status;
}

function lerFiltroDeTop3(valor: unknown): boolean | undefined {
  const texto = lerTextoInformado(valor)?.trim().toLowerCase() ?? '';

  if (TOP3_SIM.includes(texto)) {
    return true;
  }

  return TOP3_NAO.includes(texto) ? false : undefined;
}
