import { NIVEIS, type Escalonamento, type FiltroEscalonamentos } from '../api/contrato';
import { BarraDeFiltros, Selecao } from '../components/Campos';
import { TrilhaDeNiveis } from '../components/Escalada';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { Marcador, Selo } from '../components/Selo';
import { useEscalonamentos } from '../lib/consultas';
import { lerNivel } from '../lib/filtros';
import { formatarDataHora, pluralizar, textoOuVazio } from '../lib/formatar';
import { navegar } from '../lib/navegacao';
import { rotuloStatus, rotuloTipoMovimento } from '../lib/rotulos';

const OPCOES_NIVEL = [
  { valor: '', texto: 'Todos' },
  ...NIVEIS.map((nivel) => ({ valor: nivel, texto: nivel })),
];

export function TelaEscalonamentos({ filtro }: { filtro: FiltroEscalonamentos }) {
  const consulta = useEscalonamentos(filtro);
  const filtrar = (mudanca: Partial<FiltroEscalonamentos>) =>
    navegar({ tela: 'escalonamentos', filtro: { ...filtro, ...mudanca } }, { substituir: true });
  const filtrado = filtro.nivelOrigem !== undefined || filtro.nivelDestino !== undefined;

  return (
    <>
      <header className="tela__cabeca">
        <h1>Escalonamentos</h1>
        <p className="tela__sub">
          Trilha de subida N1 → N5, com o vínculo ao escalonamento anterior e o PIAP de origem.
        </p>
      </header>

      <BarraDeFiltros
        aoLimpar={
          filtrado ? () => filtrar({ nivelOrigem: undefined, nivelDestino: undefined }) : undefined
        }
      >
        <Selecao
          rotulo="Nível de origem"
          valor={filtro.nivelOrigem ?? ''}
          opcoes={OPCOES_NIVEL}
          aoMudar={(valor) => filtrar({ nivelOrigem: lerNivel(valor) })}
        />
        <Selecao
          rotulo="Nível de destino"
          valor={filtro.nivelDestino ?? ''}
          opcoes={OPCOES_NIVEL}
          aoMudar={(valor) => filtrar({ nivelDestino: lerNivel(valor) })}
        />
      </BarraDeFiltros>

      <ListaPaginada
        consulta={consulta}
        rotuloCarregando="Carregando escalonamentos"
        substantivo={['escalonamento exibido', 'escalonamentos exibidos']}
        vazio={
          <Vazio titulo="Nenhum escalonamento com esses níveis">
            Troque a origem ou o destino.
          </Vazio>
        }
      >
        {(escalonamentos) => (
          <ul className="cartoes cartoes--grade">
            {escalonamentos.map((escalonamento) => (
              <CartaoEscalonamento key={escalonamento.id} escalonamento={escalonamento} />
            ))}
          </ul>
        )}
      </ListaPaginada>
    </>
  );
}

function CartaoEscalonamento({ escalonamento }: { escalonamento: Escalonamento }) {
  const anterior = escalonamento.escalonamento_anterior;
  const piap = escalonamento.piap_resumo;

  return (
    <li className="cartao">
      <div className="cartao__topo">
        <h2 className="cartao__titulo">
          Escalonamento #{escalonamento.id}
          <span className="cartao__salto">
            {' '}
            {escalonamento.nivel_origem} → {escalonamento.nivel_destino}
          </span>
        </h2>
        {escalonamento.tipo_movimento !== undefined && (
          <Selo rotulo={rotuloTipoMovimento(escalonamento.tipo_movimento)} contexto="Movimento" />
        )}
        {escalonamento.profundidade_cadeia !== undefined && (
          <Marcador>
            {`Cadeia com ${pluralizar(escalonamento.profundidade_cadeia, 'elo', 'elos')}`}
          </Marcador>
        )}
      </div>

      <TrilhaDeNiveis origem={escalonamento.nivel_origem} destino={escalonamento.nivel_destino} />

      <p>{escalonamento.motivo}</p>

      <dl className="definicoes">
        <dt>Vínculo anterior</dt>
        <dd>
          {anterior === null
            ? 'Início da cadeia'
            : `Escalonamento #${anterior.id} (${textoOuVazio(anterior.nivel_origem)} → ${textoOuVazio(anterior.nivel_destino)})`}
        </dd>
        <dt>PIAP #{escalonamento.piap_id}</dt>
        <dd>
          {piap === null ? (
            'Resumo indisponível'
          ) : (
            <>
              {textoOuVazio(piap.problema)} · Planta #{piap.planta_id}{' '}
              {piap.status !== null && (
                <Selo rotulo={rotuloStatus(piap.status)} contexto="Status do PIAP" />
              )}
            </>
          )}
        </dd>
        <dt>Registrado em</dt>
        <dd className="tnum">{formatarDataHora(escalonamento.criado_em)}</dd>
      </dl>
    </li>
  );
}
