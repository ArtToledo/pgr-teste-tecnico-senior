import type { ReactNode } from 'react';
import type {
  IndicadorDaReuniao,
  Participante,
  PiapDaReuniao,
  PlanoDeAcao,
  ResumoReuniao,
} from '../api/contrato';
import { CadeiaDeEscalonamento } from '../components/Escalada';
import { Carregando, Falha, FalhaAoAtualizar, Vazio } from '../components/Estados';
import { Medicao } from '../components/Medicao';
import { Comentarios, MarcadoresPiap } from '../components/Ocorrencias';
import { Marcador, Nivel, Selo } from '../components/Selo';
import { useResumoDaReuniao } from '../lib/consultas';
import {
  formatarData,
  formatarDataHora,
  formatarDuracao,
  formatarHora,
  formatarValor,
  referenciaA,
  textoOuVazio,
} from '../lib/formatar';
import { Elo } from '../lib/navegacao';
import { pilaresEmOrdem } from '../lib/resumo';
import { rotuloSemaforo, rotuloStatus, textoDoPeriodo } from '../lib/rotulos';

const VOLTAR = { tela: 'reunioes', filtro: {} } as const;

export function TelaResumo({ reuniaoId }: { reuniaoId: number }) {
  const consulta = useResumoDaReuniao(reuniaoId);

  return (
    <>
      <Elo para={VOLTAR} className="voltar">
        ← Reuniões
      </Elo>
      {consulta.isPending ? (
        <Carregando rotulo="Carregando resumo da reunião" linhas={5} />
      ) : consulta.data === undefined ? (
        <>
          <header className="tela__cabeca">
            <h1>Reunião #{reuniaoId}</h1>
          </header>
          <Falha
            erro={consulta.error}
            titulo="Não foi possível abrir o resumo"
            aoTentarNovamente={() => void consulta.refetch()}
          />
        </>
      ) : (
        <>
          <FalhaAoAtualizar
            erro={consulta.error}
            aoTentarNovamente={() => void consulta.refetch()}
          />
          <Resumo resumo={consulta.data} />
        </>
      )}
    </>
  );
}

function Resumo({ resumo }: { resumo: ResumoReuniao }) {
  const { reuniao } = resumo;
  const planta = reuniao.planta;

  return (
    <article className="resumo">
      <header className="tela__cabeca">
        <div className="tela__titulo">
          <Nivel nivel={reuniao.nivel} />
          <h1>Reunião #{reuniao.id}</h1>
          <Selo rotulo={rotuloStatus(reuniao.status)} contexto="Status" />
        </div>
        <p className="tela__sub">
          {planta === null
            ? referenciaA('Planta', reuniao.planta_id, 'Planta não informada')
            : `${textoOuVazio(planta.nome)} (${textoOuVazio(planta.codigo)})`}{' '}
          · {formatarData(reuniao.data_reuniao)}, {reuniao.dia_semana} ·{' '}
          {formatarHora(reuniao.inicio)}–{formatarHora(reuniao.fim)}
        </p>
        <Medicao medicao={resumo} />
      </header>

      <dl className="metricas metricas--destaque">
        <div className="metrica">
          <dt>Cronômetro da reunião</dt>
          <dd className="tnum">{formatarDuracao(reuniao.campo_timer_segundos)}</dd>
        </div>
        <div className="metrica">
          <dt>Soma dos pilares</dt>
          <dd className="tnum">{formatarDuracao(resumo.tempo_total_pilares_segundos)}</dd>
        </div>
        <div className="metrica">
          <dt>Presença</dt>
          <dd className="tnum">
            {resumo.presentes} presentes · {resumo.ausentes} ausentes
          </dd>
        </div>
        <div className="metrica">
          <dt>Pilar mais demorado</dt>
          <dd>{resumo.pilar_mais_demorado === '' ? '—' : resumo.pilar_mais_demorado}</dd>
        </div>
      </dl>

      {reuniao.resumo_texto !== '' && <p className="resumo__texto">{reuniao.resumo_texto}</p>}

      <div className="resumo__grade">
        <Secao titulo="Pilares" contagem={resumo.pilares.length}>
          <Pilares resumo={resumo} />
        </Secao>
        <Secao titulo="Participantes" contagem={resumo.participantes.length}>
          <Participantes participantes={resumo.participantes} />
        </Secao>
      </div>

      <Secao titulo="Indicadores" contagem={resumo.indicadores.length}>
        <Indicadores indicadores={resumo.indicadores} />
      </Secao>

      <Secao titulo="Planos de ação" contagem={resumo.planos_acao.length}>
        <Planos planos={resumo.planos_acao} />
      </Secao>

      <Secao titulo="PIAPS" contagem={resumo.piaps.length}>
        <Piaps piaps={resumo.piaps} />
      </Secao>

      <Secao titulo="Comentários" contagem={resumo.comentarios.length}>
        <Comentarios comentarios={resumo.comentarios} vazio="Nenhum comentário na reunião." />
      </Secao>
    </article>
  );
}

function Secao({
  titulo,
  contagem,
  children,
}: {
  titulo: string;
  contagem: number;
  children: ReactNode;
}) {
  return (
    <section className="secao" aria-label={titulo}>
      <h2 className="secao__titulo">
        {titulo} <span className="secao__contagem tnum">{contagem}</span>
      </h2>
      {children}
    </section>
  );
}

function Pilares({ resumo }: { resumo: ResumoReuniao }) {
  if (resumo.pilares.length === 0) return <Vazio titulo="Nenhum pilar cronometrado." />;

  const maisDemorado = resumo.pilar_mais_demorado;
  const maior = Math.max(...resumo.pilares.map((pilar) => pilar.timer_segundos), 1);

  return (
    <ol className="pilares">
      {pilaresEmOrdem(resumo.pilares).map((pilar) => {
        const destaque = pilar.descricao === maisDemorado;

        return (
          <li key={pilar.pilar_id} className="pilar" data-destaque={destaque}>
            <div className="pilar__linha">
              <span className="pilar__ordem tnum">{pilar.ordem}</span>
              <span className="pilar__nome">{pilar.descricao}</span>
              {destaque && <Marcador>mais demorado</Marcador>}
              <span className="pilar__tempo tnum">{formatarDuracao(pilar.timer_segundos)}</span>
            </div>
            <div className="pilar__barra" aria-hidden="true">
              <span style={{ width: `${(pilar.timer_segundos / maior) * 100}%` }} />
            </div>
            {pilar.observacao !== '' && <p className="pilar__obs">{pilar.observacao}</p>}
          </li>
        );
      })}
    </ol>
  );
}

function Participantes({ participantes }: { participantes: Participante[] }) {
  if (participantes.length === 0) return <Vazio titulo="Lista de presença vazia." />;

  return (
    <ul className="participantes">
      {participantes.map((pessoa) => (
        <li key={pessoa.pessoa_id} className="participante">
          <div>
            <p className="participante__nome">{pessoa.nome}</p>
            <p className="dica">
              {pessoa.papel} · {textoOuVazio(pessoa.cargo)}
            </p>
          </div>
          <Selo
            rotulo={
              pessoa.presente
                ? { texto: 'Presente', tom: 'ok' }
                : { texto: 'Ausente', tom: 'neutro' }
            }
          />
        </li>
      ))}
    </ul>
  );
}

function Indicadores({ indicadores }: { indicadores: IndicadorDaReuniao[] }) {
  if (indicadores.length === 0) return <Vazio titulo="Nenhum indicador apurado na reunião." />;

  return (
    <div className="tabela-rolavel" tabIndex={0} role="region" aria-label="Tabela de indicadores">
      <table className="tabela">
        <thead>
          <tr>
            <th scope="col">Indicador</th>
            <th scope="col">Período</th>
            <th scope="col" className="num">
              Real
            </th>
            <th scope="col" className="num">
              Acumulado
            </th>
            <th scope="col" className="num">
              Override
            </th>
            <th scope="col" className="num">
              Efetivo
            </th>
            <th scope="col" className="num">
              Meta
            </th>
            <th scope="col">Semáforo</th>
          </tr>
        </thead>
        <tbody>
          {indicadores.map((indicador) => (
            <tr key={indicador.id}>
              <th scope="row">
                {indicador.nome}
                <span className="dica"> · {indicador.origem}</span>
              </th>
              <td className="tnum">
                {formatarData(indicador.periodo)}
                <span className="dica"> · meta {textoDoPeriodo(indicador.tipo_periodo)}</span>
              </td>
              <td className="num tnum">{formatarValor(indicador.real, indicador.unidade)}</td>
              <td className="num tnum">{formatarValor(indicador.acumulado, indicador.unidade)}</td>
              <td className="num tnum">
                {indicador.override_valor === null ? (
                  '—'
                ) : (
                  <Marcador>{formatarValor(indicador.override_valor, indicador.unidade)}</Marcador>
                )}
              </td>
              <td className="num tnum">
                {formatarValor(indicador.valor_efetivo, indicador.unidade)}
              </td>
              <td className="num tnum">{formatarValor(indicador.meta, indicador.unidade)}</td>
              <td>
                <Selo rotulo={rotuloSemaforo(indicador.semaforo)} contexto="Semáforo" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Planos({ planos }: { planos: PlanoDeAcao[] }) {
  if (planos.length === 0) return <Vazio titulo="Nenhum plano de ação formalizado." />;

  return (
    <ul className="cartoes">
      {planos.map((plano) => (
        <li key={plano.id} className="cartao">
          <div className="cartao__topo">
            <h3 className="cartao__titulo">Plano #{plano.id}</h3>
            <Selo rotulo={rotuloStatus(plano.status)} contexto="Status" />
            {plano.semaforo !== '' && (
              <Selo rotulo={rotuloSemaforo(plano.semaforo)} contexto="Prazo" />
            )}
          </div>
          <p>{plano.descricao}</p>
          <p className="cartao__meta">
            <span>
              Dono:{' '}
              {plano.dono === null
                ? 'não informado'
                : `${textoOuVazio(plano.dono.nome)} (${textoOuVazio(plano.dono.cargo)})`}
            </span>
            <span className="tnum">Prazo {formatarData(plano.prazo)}</span>
          </p>
          {plano.comentarios.length > 0 && (
            <ul className="comentarios comentarios--compacto">
              {plano.comentarios.map((comentario, indice) => (
                <li key={indice} className="comentario">
                  <p className="comentario__cabeca tnum">
                    {formatarDataHora(comentario.criado_em)}
                  </p>
                  <p>{textoOuVazio(comentario.texto)}</p>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function Piaps({ piaps }: { piaps: PiapDaReuniao[] }) {
  if (piaps.length === 0) return <Vazio titulo="Nenhuma anomalia apontada." />;

  return (
    <ul className="cartoes">
      {piaps.map((piap) => (
        <li key={piap.id} className="cartao">
          <div className="cartao__topo">
            <h3 className="cartao__titulo">PIAP #{piap.id}</h3>
            {piap.status !== null && <Selo rotulo={rotuloStatus(piap.status)} contexto="Status" />}
            <MarcadoresPiap piap={piap} />
          </div>
          <p>{textoOuVazio(piap.problema)}</p>
          <dl className="definicoes">
            <dt>Impacto</dt>
            <dd>{textoOuVazio(piap.impacto)}</dd>
            <dt>Ação imediata</dt>
            <dd>{textoOuVazio(piap.acao_imediata)}</dd>
          </dl>
          <CadeiaDeEscalonamento passos={piap.escalonamentos} />
        </li>
      ))}
    </ul>
  );
}
