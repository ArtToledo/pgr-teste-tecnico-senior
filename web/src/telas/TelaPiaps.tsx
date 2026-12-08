import type { Paginacao } from '../lib/paginacao';
import type { FiltroPiaps, Piap } from '../api/contrato';
import { CabecaDaTela } from '../components/CabecaDaTela';
import { BarraDeFiltros, Selecao } from '../components/Campos';
import { CadeiaDeEscalonamento } from '../components/Escada';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { Comentarios, MarcadoresPiap, QuadroPiap } from '../components/Ocorrencias';
import { Sinal } from '../components/Sinal';
import { usePiaps } from '../lib/consultas';
import { lerSimNao } from '../lib/filtros';
import { formatarDataHora, idInformado, referenciaA, textoOuVazio } from '../lib/formatar';
import { Elo, navegar } from '../lib/navegacao';
import {
  OPCOES_DE_STATUS_DO_PIAP,
  OPCOES_DE_TOP3,
  comOpcaoTodos,
  lerOpcao,
} from '../lib/opcoes-de-filtro';
import { rotuloPrioridade, rotuloStatus } from '../lib/rotulos';

const OPCOES_STATUS = comOpcaoTodos(OPCOES_DE_STATUS_DO_PIAP);
const OPCOES_TOP3 = comOpcaoTodos(OPCOES_DE_TOP3);

export function TelaPiaps({ filtro, paginacao }: { filtro: FiltroPiaps; paginacao: Paginacao }) {
  const consulta = usePiaps(filtro, paginacao);
  const paginar = (destino: Paginacao) => navegar({ tela: 'piaps', filtro, paginacao: destino });
  const filtrar = (mudanca: Partial<FiltroPiaps>) =>
    navegar(
      { tela: 'piaps', filtro: { ...filtro, ...mudanca }, paginacao: { limite: paginacao.limite } },
      { substituir: true },
    );
  const filtrado = filtro.status !== undefined || filtro.top3 !== undefined;

  return (
    <>
      <CabecaDaTela
        sobretitulo="Problema · Impacto · Ação imediata"
        titulo="PIAPS"
        pergunta="Quais anomalias do turno pedem prioridade, ida ao local ou suporte de outra área?"
        medicao={consulta.isPlaceholderData ? undefined : consulta.data}
      >
        <BarraDeFiltros
          aoLimpar={filtrado ? () => filtrar({ status: undefined, top3: undefined }) : undefined}
        >
          <Selecao
            rotulo="Status"
            valor={filtro.status ?? ''}
            opcoes={OPCOES_STATUS}
            aoMudar={(valor) => filtrar({ status: lerOpcao(valor, OPCOES_DE_STATUS_DO_PIAP) })}
          />
          <Selecao
            rotulo="Top 3"
            valor={filtro.top3 === undefined ? '' : String(filtro.top3)}
            opcoes={OPCOES_TOP3}
            aoMudar={(valor) => filtrar({ top3: lerSimNao(valor) })}
          />
        </BarraDeFiltros>
      </CabecaDaTela>

      <ListaPaginada
        consulta={consulta}
        paginacao={paginacao}
        aoPaginar={paginar}
        rotuloCarregando="Carregando PIAPS"
        forma="registros"
        substantivo={['PIAP', 'PIAPS']}
        vazio={
          <Vazio titulo="Nenhum PIAP com esses filtros">
            Troque o status ou o filtro de top 3.
          </Vazio>
        }
        classeDaLista="registros"
        classeDoItem="registro"
      >
        {(piap) => <RegistroPiap piap={piap} />}
      </ListaPaginada>
    </>
  );
}

function RegistroPiap({ piap }: { piap: Piap }) {
  return (
    <>
      <div className="registro__cabeca">
        <h2 className="registro__titulo">
          <span className="dado">PIAP #{piap.id}</span>
        </h2>
        <Sinal rotulo={rotuloPrioridade(piap.prioridade)} contexto="Prioridade" />
        <Sinal rotulo={rotuloStatus(piap.status)} contexto="Status" />
        <MarcadoresPiap piap={piap} />
      </div>

      <p className="registro__origem">
        <span>{referenciaA('Planta', piap.planta_id, 'Planta não informada')}</span>
        {idInformado(piap.reuniao_id) ? (
          <Elo para={{ tela: 'resumo', reuniaoId: piap.reuniao_id }}>
            Reunião #{piap.reuniao_id}
          </Elo>
        ) : (
          <span>Reunião não informada</span>
        )}
        <span>
          {piap.criado_por === null
            ? 'Autor não informado'
            : `${textoOuVazio(piap.criado_por.nome)} · ${textoOuVazio(piap.criado_por.cargo)}`}
        </span>
        <span className="dado">{formatarDataHora(piap.criado_em)}</span>
      </p>

      <QuadroPiap piap={piap} />

      <div className="registro__pe">
        <section aria-label={`Escalonamentos do PIAP #${piap.id}`}>
          <h3 className="rotulo">Escalonamentos</h3>
          <CadeiaDeEscalonamento passos={piap.escalonamentos} />
        </section>
        <section aria-label={`Comentários recentes do PIAP #${piap.id}`}>
          <h3 className="rotulo">Comentários recentes</h3>
          <Comentarios comentarios={piap.comentarios} vazio="Sem comentários." />
        </section>
      </div>
    </>
  );
}
