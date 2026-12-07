import type { FiltroPiaps, Piap } from '../api/contrato';
import { BarraDeFiltros, Selecao } from '../components/Campos';
import { CadeiaDeEscalonamento } from '../components/Escalada';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { Comentarios, MarcadoresPiap } from '../components/Ocorrencias';
import { Selo } from '../components/Selo';
import { usePiaps } from '../lib/consultas';
import { lerSimNao, lerStatus } from '../lib/filtros';
import { formatarDataHora, idInformado, referenciaA, textoOuVazio } from '../lib/formatar';
import { Elo, navegar } from '../lib/navegacao';
import { STATUS_PIAP, rotuloPrioridade, rotuloStatus } from '../lib/rotulos';

const OPCOES_STATUS = [
  { valor: '', texto: 'Todos' },
  ...STATUS_PIAP.map((status) => ({ valor: status, texto: rotuloStatus(status).texto })),
];

const OPCOES_TOP3 = [
  { valor: '', texto: 'Todos' },
  { valor: 'true', texto: 'Somente top 3' },
  { valor: 'false', texto: 'Fora do top 3' },
];

export function TelaPiaps({ filtro }: { filtro: FiltroPiaps }) {
  const consulta = usePiaps(filtro);
  const filtrar = (mudanca: Partial<FiltroPiaps>) =>
    navegar({ tela: 'piaps', filtro: { ...filtro, ...mudanca } }, { substituir: true });
  const filtrado = filtro.status !== undefined || filtro.top3 !== undefined;

  return (
    <>
      <header className="tela__cabeca">
        <h1>PIAPS</h1>
        <p className="tela__sub">
          Anomalias apontadas nas reuniões, com marcadores, prioridade, escalonamentos e comentários
          recentes.
        </p>
      </header>

      <BarraDeFiltros
        aoLimpar={filtrado ? () => filtrar({ status: undefined, top3: undefined }) : undefined}
      >
        <Selecao
          rotulo="Status"
          valor={filtro.status ?? ''}
          opcoes={
            filtro.status === undefined ||
            OPCOES_STATUS.some((opcao) => opcao.valor === filtro.status)
              ? OPCOES_STATUS
              : [
                  ...OPCOES_STATUS,
                  { valor: filtro.status, texto: rotuloStatus(filtro.status).texto },
                ]
          }
          aoMudar={(valor) => filtrar({ status: lerStatus(valor) })}
        />
        <Selecao
          rotulo="Top 3"
          valor={filtro.top3 === undefined ? '' : String(filtro.top3)}
          opcoes={OPCOES_TOP3}
          aoMudar={(valor) => filtrar({ top3: lerSimNao(valor) })}
        />
      </BarraDeFiltros>

      <ListaPaginada
        consulta={consulta}
        rotuloCarregando="Carregando PIAPS"
        substantivo={['PIAP exibido', 'PIAPS exibidos']}
        vazio={
          <Vazio titulo="Nenhum PIAP com esses filtros">
            Troque o status ou o filtro de top 3.
          </Vazio>
        }
      >
        {(piaps) => (
          <ul className="cartoes">
            {piaps.map((piap) => (
              <CartaoPiap key={piap.id} piap={piap} />
            ))}
          </ul>
        )}
      </ListaPaginada>
    </>
  );
}

function CartaoPiap({ piap }: { piap: Piap }) {
  return (
    <li className="cartao">
      <div className="cartao__topo">
        <h2 className="cartao__titulo">PIAP #{piap.id}</h2>
        <Selo rotulo={rotuloStatus(piap.status)} contexto="Status" />
        <Selo rotulo={rotuloPrioridade(piap.prioridade)} contexto="Prioridade" />
        <MarcadoresPiap piap={piap} />
      </div>

      <p className="cartao__destaque">{piap.problema}</p>

      <p className="cartao__meta">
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
            : `${textoOuVazio(piap.criado_por.nome)} (${textoOuVazio(piap.criado_por.cargo)})`}
        </span>
        <span className="tnum">{formatarDataHora(piap.criado_em)}</span>
      </p>

      <dl className="definicoes">
        <dt>Impacto</dt>
        <dd>{textoOuVazio(piap.impacto)}</dd>
        <dt>Ação imediata</dt>
        <dd>{textoOuVazio(piap.acao_imediata)}</dd>
      </dl>

      <div className="cartao__colunas">
        <div>
          <h3 className="cartao__subtitulo">Escalonamentos</h3>
          <CadeiaDeEscalonamento passos={piap.escalonamentos} />
        </div>
        <div>
          <h3 className="cartao__subtitulo">Comentários recentes</h3>
          <Comentarios comentarios={piap.comentarios} vazio="Sem comentários." />
        </div>
      </div>
    </li>
  );
}
