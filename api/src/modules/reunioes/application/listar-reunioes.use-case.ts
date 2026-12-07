import { Inject, Injectable } from '@nestjs/common';
import {
  CODIGOS_DOS_NIVEIS,
  type CodigoDoNivel,
  NivelHierarquico,
  Turno,
} from '@/modules/reunioes/domain';
import {
  type ConsultaPaginada,
  ErroDeParametroInvalido,
  lerIdentificadorOpcional,
  lerPaginacao,
  lerTextoInformado,
  linhasABuscar,
  MEDIDOR_DA_REQUISICAO,
  type MedidorDaRequisicao,
  montarPagina,
  type RespostaPaginada,
  respostaPaginada,
} from '@/shared/application';
import { LISTAGEM_DE_REUNIOES, type ListagemDeReunioesPort } from './listagem-de-reunioes.port';
import {
  apresentarReuniaoDaListagem,
  type ItemDaListagemDeReunioes,
} from './reuniao-da-listagem.presenter';

export const LIMITE_PADRAO_DE_REUNIOES = 12;

export interface ParametrosDaListagemDeReunioes extends ConsultaPaginada {
  readonly plantaId?: unknown;
  readonly nivel?: unknown;
  readonly turno?: unknown;
}

@Injectable()
export class ListarReunioesUseCase {
  constructor(
    @Inject(LISTAGEM_DE_REUNIOES) private readonly listagem: ListagemDeReunioesPort,
    @Inject(MEDIDOR_DA_REQUISICAO) private readonly medidor: MedidorDaRequisicao,
  ) {}

  async execute(
    parametros: ParametrosDaListagemDeReunioes,
  ): Promise<RespostaPaginada<ItemDaListagemDeReunioes>> {
    const plantaId = lerIdentificadorOpcional(
      parametros.plantaId,
      (valorRecebido) =>
        new ErroDeParametroInvalido('plantaId inválido', { valor_recebido: valorRecebido }),
    );
    const nivel = lerNivel(parametros.nivel);
    const paginacao = lerPaginacao(parametros, LIMITE_PADRAO_DE_REUNIOES);

    const reunioes = await this.listagem.listar({
      plantaId: plantaId ?? null,
      nivel,
      turno: Turno.de(lerTextoInformado(parametros.turno)),
      aposId: paginacao.cursor,
      quantidade: linhasABuscar(paginacao),
    });
    const pagina = montarPagina(reunioes, paginacao, (reuniao) => Number(reuniao.id));

    return respostaPaginada(
      { itens: pagina.itens.map(apresentarReuniaoDaListagem), proximoCursor: pagina.proximoCursor },
      this.medidor.medir(),
    );
  }
}

function lerNivel(valor: unknown): CodigoDoNivel | null {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return null;
  }

  const nivel = NivelHierarquico.de(texto);

  if (!nivel) {
    throw new ErroDeParametroInvalido('nivel inválido', { valores_aceitos: CODIGOS_DOS_NIVEIS });
  }

  return nivel.codigo;
}
