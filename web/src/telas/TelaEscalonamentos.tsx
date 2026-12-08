import type { Paginacao } from '../lib/paginacao';
import type { Escalonamento, FiltroEscalonamentos } from '../api/contrato';
import { CabecaDaTela } from '../components/CabecaDaTela';
import { BarraDeFiltros, Selecao } from '../components/Campos';
import { EscadaDeNiveis } from '../components/Escada';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { Sinal } from '../components/Sinal';
import { useEscalonamentos } from '../lib/consultas';
import { OPCOES_DE_NIVEL, comOpcaoTodos, lerOpcao } from '../lib/opcoes-de-filtro';
import {
  formatarDataHora,
  formatarNumero,
  pluralizar,
  referenciaA,
  textoOuVazio,
} from '../lib/formatar';
import { navegar } from '../lib/navegacao';
import { rotuloStatus, rotuloTipoMovimento } from '../lib/rotulos';

const OPCOES_NIVEL = comOpcaoTodos(OPCOES_DE_NIVEL);
const ELOS_DESENHADOS = 8;

export function TelaEscalonamentos({
  filtro,
  paginacao,
}: {
  filtro: FiltroEscalonamentos;
  paginacao: Paginacao;
}) {
  const consulta = useEscalonamentos(filtro, paginacao);
  const paginar = (destino: Paginacao) =>
    navegar({ tela: 'escalonamentos', filtro, paginacao: destino });
  const filtrar = (mudanca: Partial<FiltroEscalonamentos>) =>
    navegar(
      {
        tela: 'escalonamentos',
        filtro: { ...filtro, ...mudanca },
        paginacao: { limite: paginacao.limite },
      },
      { substituir: true },
    );
  const filtrado = filtro.nivelOrigem !== undefined || filtro.nivelDestino !== undefined;

  return (
    <>
      <CabecaDaTela
        sobretitulo="Trilha N1 → N5"
        titulo="Escalonamentos"
        pergunta="Para qual nível cada problema subiu, em que compasso e por quê?"
        medicao={consulta.isPlaceholderData ? undefined : consulta.data}
      >
        <BarraDeFiltros
          aoLimpar={
            filtrado
              ? () => filtrar({ nivelOrigem: undefined, nivelDestino: undefined })
              : undefined
          }
        >
          <Selecao
            rotulo="Nível de origem"
            valor={filtro.nivelOrigem ?? ''}
            opcoes={OPCOES_NIVEL}
            aoMudar={(valor) => filtrar({ nivelOrigem: lerOpcao(valor, OPCOES_DE_NIVEL) })}
          />
          <Selecao
            rotulo="Nível de destino"
            valor={filtro.nivelDestino ?? ''}
            opcoes={OPCOES_NIVEL}
            aoMudar={(valor) => filtrar({ nivelDestino: lerOpcao(valor, OPCOES_DE_NIVEL) })}
          />
        </BarraDeFiltros>
      </CabecaDaTela>

      <ListaPaginada
        consulta={consulta}
        paginacao={paginacao}
        aoPaginar={paginar}
        rotuloCarregando="Carregando escalonamentos"
        forma="registros"
        substantivo={['escalonamento', 'escalonamentos']}
        vazio={
          <Vazio titulo="Nenhum escalonamento com esses níveis">
            Troque a origem ou o destino.
          </Vazio>
        }
        classeDaLista="eventos"
        classeDoItem="evento"
      >
        {(escalonamento) => <EventoDeEscalonamento escalonamento={escalonamento} />}
      </ListaPaginada>
    </>
  );
}

function EventoDeEscalonamento({ escalonamento }: { escalonamento: Escalonamento }) {
  const anterior = escalonamento.escalonamento_anterior;
  const piap = escalonamento.piap_resumo;
  const profundidade = escalonamento.profundidade_cadeia;

  return (
    <>
      <div className="evento__escada">
        <EscadaDeNiveis origem={escalonamento.nivel_origem} destino={escalonamento.nivel_destino} />
      </div>

      <div className="evento__movimento">
        <h2 className="evento__titulo">
          <span className="evento__id dado">#{escalonamento.id}</span>
          <span className="evento__salto">
            {escalonamento.nivel_origem}
            <span aria-hidden="true"> → </span>
            <span className="visually-hidden"> para </span>
            {escalonamento.nivel_destino}
          </span>
        </h2>
        <Sinal rotulo={rotuloTipoMovimento(escalonamento.tipo_movimento)} contexto="Movimento" />
        <p className="evento__cadeia">
          <span className="evento__elos" aria-hidden="true">
            {Array.from({ length: Math.min(profundidade, ELOS_DESENHADOS) }, (_, indice) => (
              <span key={indice} className="evento__elo" />
            ))}
          </span>
          {`Cadeia com ${pluralizar(profundidade, 'elo', 'elos')}`}
        </p>
      </div>

      <div className="evento__motivo">
        <p className="rotulo">Justificativa</p>
        <p>{escalonamento.motivo}</p>
        <p className="evento__quando dado">{formatarDataHora(escalonamento.criado_em)}</p>
      </div>

      <dl className="evento__origem">
        <div>
          <dt className="rotulo">
            {referenciaA('PIAP', escalonamento.piap_id, 'PIAP não informado')}
          </dt>
          <dd>
            {piap === null ? (
              'Resumo indisponível'
            ) : (
              <>
                <span className="evento__problema">{textoOuVazio(piap.problema)}</span>
                <span className="evento__planta">
                  {referenciaA('Planta', piap.planta_id, 'Planta não informada')}
                </span>
                {piap.status !== null && (
                  <Sinal rotulo={rotuloStatus(piap.status)} contexto="Status do PIAP" />
                )}
              </>
            )}
          </dd>
        </div>
        <div>
          <dt className="rotulo">Vínculo anterior</dt>
          <dd className="dado">
            {anterior === null
              ? 'Início da cadeia'
              : `#${formatarNumero(anterior.id)} · ${textoOuVazio(anterior.nivel_origem)} → ${textoOuVazio(anterior.nivel_destino)}`}
          </dd>
        </div>
      </dl>
    </>
  );
}
