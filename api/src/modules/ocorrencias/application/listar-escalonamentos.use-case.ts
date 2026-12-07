import { Inject, Injectable } from '@nestjs/common';
import { type CodigoDoNivel, NivelHierarquico } from '@/modules/reunioes/domain';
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
import {
  CONSULTA_DE_ESCALONAMENTOS,
  type ConsultaDeEscalonamentosPort,
} from './consulta-de-escalonamentos.port';
import { apresentarEscalonamentos, type EscalonamentoApresentado } from './escalonamento.presenter';

export const LIMITE_PADRAO_DE_ESCALONAMENTOS = 15;

export interface ParametrosDaListagemDeEscalonamentos extends ConsultaPaginada {
  readonly nivelOrigem?: unknown;
  readonly nivelDestino?: unknown;
}

@Injectable()
export class ListarEscalonamentosUseCase {
  constructor(
    @Inject(CONSULTA_DE_ESCALONAMENTOS) private readonly consulta: ConsultaDeEscalonamentosPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  async execute(
    parametros: ParametrosDaListagemDeEscalonamentos,
  ): Promise<RespostaPaginada<EscalonamentoApresentado>> {
    const nivelOrigem = lerFiltroDeNivel(parametros.nivelOrigem, 'nivelOrigem inválido');
    const nivelDestino = lerFiltroDeNivel(parametros.nivelDestino, 'nivelDestino inválido');
    const paginacao = lerPaginacao(parametros, LIMITE_PADRAO_DE_ESCALONAMENTOS);

    const trilha = await this.consulta.listar({
      nivelOrigem,
      nivelDestino,
      cursor: paginacao.cursor,
      quantidade: linhasABuscar(paginacao),
    });
    const pagina = montarPagina(trilha.escalonamentos, paginacao, (item) => Number(item.id));

    return respostaPaginada(
      { ...pagina, itens: apresentarEscalonamentos(pagina.itens, trilha.anteriores) },
      this.medidor.medir(),
    );
  }
}

function lerFiltroDeNivel(valor: unknown, mensagemDeErro: string): CodigoDoNivel | undefined {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return undefined;
  }

  const nivel = NivelHierarquico.de(texto);

  if (!nivel) {
    throw new ErroDeParametroInvalido(mensagemDeErro);
  }

  return nivel.codigo;
}
