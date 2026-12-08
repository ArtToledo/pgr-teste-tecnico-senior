import { Fragment } from 'react';
import type {
  IndicadorDaReuniao,
  Participante,
  PiapDaReuniao,
  PlanoDeAcao,
  ResumoReuniao,
} from '../api/contrato';
import { CabecaDaTela } from '../components/CabecaDaTela';
import { CadeiaDeEscalonamento } from '../components/Escada';
import { FaixaDePilares } from '../components/FaixaDePilares';
import { Secao } from '../components/Secao';
import { Carregando, Falha, FalhaAoAtualizar, Vazio } from '../components/Estados';
import { IndicadorDeNivel } from '../components/Marca';
import { Comentarios, MarcadoresPiap, QuadroPiap } from '../components/Ocorrencias';
import { Sinal, Verificacao } from '../components/Sinal';
import { useResumoDaReuniao } from '../lib/consultas';
import {
  formatarCronometro,
  formatarData,
  formatarDataHora,
  formatarHora,
  formatarNumero,
  formatarValor,
  referenciaA,
  textoOuVazio,
} from '../lib/formatar';
import { Elo } from '../lib/navegacao';
import type { ListaDeReunioes } from '../lib/rotas';
import { rotuloSemaforo, rotuloStatus, textoDoPeriodo } from '../lib/rotulos';

const LIVRO_SEM_FILTRO: ListaDeReunioes = { filtro: {}, paginacao: {} };

export function TelaResumo({
  reuniaoId,
  origem = LIVRO_SEM_FILTRO,
}: {
  reuniaoId: number;
  origem?: ListaDeReunioes | undefined;
}) {
  const consulta = useResumoDaReuniao(reuniaoId);

  return (
    <>
      <Elo para={{ tela: 'reunioes', ...origem }} className="voltar">
        <span aria-hidden="true">←</span> Livro de reuniões
      </Elo>
      {consulta.isPending ? (
        <Carregando rotulo="Carregando a ata da reunião" forma="ata" />
      ) : consulta.data === undefined ? (
        <>
          <CabecaDaTela
            sobretitulo="Ata da reunião"
            titulo={`Reunião #${reuniaoId}`}
            medicao={undefined}
          />
          <Falha
            erro={consulta.error}
            titulo="Não foi possível abrir a ata"
            aoTentarNovamente={() => void consulta.refetch()}
          />
        </>
      ) : (
        <>
          <FalhaAoAtualizar
            erro={consulta.error}
            aoTentarNovamente={() => void consulta.refetch()}
          />
          <Ata resumo={consulta.data} />
        </>
      )}
    </>
  );
}

function Ata({ resumo }: { resumo: ResumoReuniao }) {
  const { reuniao } = resumo;
  const planta = reuniao.planta;
  const total = resumo.presentes + resumo.ausentes;

  return (
    <article className="ata">
      <CabecaDaTela sobretitulo="Ata da reunião" titulo={`Reunião #${reuniao.id}`} medicao={resumo}>
        <dl className="ficha">
          <div className="ficha__campo ficha__campo--largo">
            <dt className="rotulo">Planta</dt>
            <dd>
              {planta === null ? (
                referenciaA('Planta', reuniao.planta_id, 'Planta não informada')
              ) : (
                <>
                  {textoOuVazio(planta.nome)}{' '}
                  <span className="dado ficha__codigo">{textoOuVazio(planta.codigo)}</span>
                </>
              )}
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Nível</dt>
            <dd>
              <IndicadorDeNivel nivel={reuniao.nivel} />
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Data</dt>
            <dd>
              <span className="dado">{formatarData(reuniao.data_reuniao)}</span>
              <span className="ficha__nota">{reuniao.dia_semana}</span>
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Horário</dt>
            <dd className="dado">
              {formatarHora(reuniao.inicio)}–{formatarHora(reuniao.fim)}
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Status</dt>
            <dd>
              <Sinal rotulo={rotuloStatus(reuniao.status)} />
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Cronômetro</dt>
            <dd className="ficha__grande dado">
              {formatarCronometro(reuniao.campo_timer_segundos)}
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Soma pilares</dt>
            <dd className="ficha__grande dado">
              {formatarCronometro(resumo.tempo_total_pilares_segundos)}
            </dd>
          </div>
          <div className="ficha__campo">
            <dt className="rotulo">Presença</dt>
            <dd className="ficha__grande dado">
              {formatarNumero(resumo.presentes)}
              <span className="ficha__de">/{formatarNumero(total)}</span>
            </dd>
          </div>
        </dl>
      </CabecaDaTela>

      {reuniao.resumo_texto !== '' && (
        <section className="ata__sintese" aria-label="Síntese">
          <h2 className="rotulo">Síntese</h2>
          <p>{reuniao.resumo_texto}</p>
        </section>
      )}

      <Secao
        numero={1}
        titulo="Tempo por pilar"
        contagem={resumo.pilares.length}
        nota={
          resumo.pilar_mais_demorado === ''
            ? undefined
            : `Mais demorado: ${resumo.pilar_mais_demorado}`
        }
      >
        <FaixaDePilares pilares={resumo.pilares} maisDemorado={resumo.pilar_mais_demorado} />
      </Secao>

      <Secao
        numero={2}
        titulo="Lista de chamada"
        contagem={resumo.participantes.length}
        nota={`${formatarNumero(resumo.presentes)} presentes · ${formatarNumero(resumo.ausentes)} ausentes`}
      >
        <ListaDeChamada participantes={resumo.participantes} />
      </Secao>

      <Secao numero={3} titulo="Indicadores" contagem={resumo.indicadores.length}>
        <Indicadores indicadores={resumo.indicadores} />
      </Secao>

      <Secao numero={4} titulo="Planos de ação" contagem={resumo.planos_acao.length}>
        <Planos planos={resumo.planos_acao} />
      </Secao>

      <Secao numero={5} titulo="PIAPS" contagem={resumo.piaps.length}>
        <Piaps piaps={resumo.piaps} />
      </Secao>

      <Secao numero={6} titulo="Comentários" contagem={resumo.comentarios.length}>
        <Comentarios comentarios={resumo.comentarios} vazio="Nenhum comentário na reunião." />
      </Secao>
    </article>
  );
}

function ListaDeChamada({ participantes }: { participantes: Participante[] }) {
  if (participantes.length === 0) return <Vazio titulo="Lista de presença vazia." />;

  return (
    <ol className="chamada">
      {participantes.map((pessoa) => (
        <li key={pessoa.pessoa_id} className="chamada__linha" data-presente={pessoa.presente}>
          <Verificacao marcado={pessoa.presente}>
            {pessoa.presente ? 'Presente' : 'Ausente'}
          </Verificacao>
          <span className="chamada__nome">{pessoa.nome}</span>
          <span className="chamada__papel">{pessoa.papel}</span>
          <span className="chamada__cargo">{textoOuVazio(pessoa.cargo)}</span>
        </li>
      ))}
    </ol>
  );
}

function Indicadores({ indicadores }: { indicadores: IndicadorDaReuniao[] }) {
  if (indicadores.length === 0) return <Vazio titulo="Nenhum indicador apurado na reunião." />;

  return (
    <div className="tabela-rolavel" tabIndex={0} role="region" aria-label="Tabela de indicadores">
      <table role="table" className="tabela tabela--empilhavel">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Indicador
            </th>
            <th role="columnheader" scope="col">
              Período
            </th>
            <th role="columnheader" scope="col" className="num">
              Real
            </th>
            <th role="columnheader" scope="col" className="num">
              Override
            </th>
            <th role="columnheader" scope="col" className="num">
              Efetivo
            </th>
            <th role="columnheader" scope="col" className="num">
              Acumulado
            </th>
            <th role="columnheader" scope="col" className="num">
              Meta
            </th>
            <th role="columnheader" scope="col">
              Semáforo
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {indicadores.map((indicador) => (
            <tr role="row" key={indicador.id}>
              <th role="rowheader" scope="row" data-rotulo="Indicador">
                {indicador.nome}
                <span className="tabela__nota">{indicador.origem}</span>
              </th>
              <td role="cell" data-rotulo="Período" className="dado">
                {formatarData(indicador.periodo)}
              </td>
              <td role="cell" data-rotulo="Real" className="num dado">
                {formatarValor(indicador.real, indicador.unidade)}
              </td>
              <td role="cell" data-rotulo="Override" className="num dado">
                {indicador.override_valor === null
                  ? '—'
                  : formatarValor(indicador.override_valor, indicador.unidade)}
              </td>
              <td role="cell" data-rotulo="Efetivo" className="num dado tabela__forte">
                {formatarValor(indicador.valor_efetivo, indicador.unidade)}
              </td>
              <td role="cell" data-rotulo="Acumulado" className="num dado">
                {formatarValor(indicador.acumulado, indicador.unidade)}
              </td>
              <td role="cell" data-rotulo="Meta" className="num dado">
                {formatarValor(indicador.meta, indicador.unidade)}
                <span className="tabela__nota">{textoDoPeriodo(indicador.tipo_periodo)}</span>
              </td>
              <td role="cell" data-rotulo="Semáforo">
                <Sinal rotulo={rotuloSemaforo(indicador.semaforo)} contexto="Semáforo" />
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
    <div
      className="tabela-rolavel"
      tabIndex={0}
      role="region"
      aria-label="Tabela de planos de ação"
    >
      <table role="table" className="tabela tabela--planos tabela--empilhavel">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Plano
            </th>
            <th role="columnheader" scope="col">
              Contramedida
            </th>
            <th role="columnheader" scope="col">
              Dono
            </th>
            <th role="columnheader" scope="col">
              Prazo
            </th>
            <th role="columnheader" scope="col">
              Status
            </th>
            <th role="columnheader" scope="col">
              Semáforo
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {planos.map((plano) => (
            <Fragment key={plano.id}>
              <tr role="row">
                <th role="rowheader" scope="row" data-rotulo="Plano" className="dado">
                  #{plano.id}
                </th>
                <td role="cell" data-rotulo="Contramedida" className="tabela__texto">
                  {plano.descricao}
                </td>
                <td role="cell" data-rotulo="Dono">
                  {plano.dono === null ? (
                    'Não informado'
                  ) : (
                    <>
                      {textoOuVazio(plano.dono.nome)}
                      <span className="tabela__nota">{textoOuVazio(plano.dono.cargo)}</span>
                    </>
                  )}
                </td>
                <td role="cell" data-rotulo="Prazo" className="dado">
                  {formatarData(plano.prazo)}
                </td>
                <td role="cell" data-rotulo="Status">
                  <Sinal rotulo={rotuloStatus(plano.status)} contexto="Status" />
                </td>
                <td role="cell" data-rotulo="Semáforo">
                  {plano.semaforo === '' ? (
                    '—'
                  ) : (
                    <Sinal rotulo={rotuloSemaforo(plano.semaforo)} contexto="Prazo" />
                  )}
                </td>
              </tr>
              {plano.comentarios.length > 0 && (
                <tr role="row" className="tabela__anexo">
                  <td role="cell" className="tabela__recuo" />
                  <td role="cell" data-rotulo="Comentários" colSpan={5}>
                    <ul className="comentarios comentarios--compacto">
                      {plano.comentarios.map((comentario, indice) => (
                        <li key={indice} className="comentario">
                          <p className="comentario__cabeca">
                            <span className="comentario__quando dado">
                              {formatarDataHora(comentario.criado_em)}
                            </span>
                          </p>
                          <p className="comentario__texto">{textoOuVazio(comentario.texto)}</p>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Piaps({ piaps }: { piaps: PiapDaReuniao[] }) {
  if (piaps.length === 0) return <Vazio titulo="Nenhuma anomalia apontada." />;

  return (
    <ul className="registros">
      {piaps.map((piap) => (
        <li key={piap.id} className="registro">
          <div className="registro__cabeca">
            <h3 className="registro__titulo">
              <span className="dado">PIAP #{piap.id}</span>
            </h3>
            {piap.status !== null && <Sinal rotulo={rotuloStatus(piap.status)} contexto="Status" />}
            <MarcadoresPiap piap={piap} />
          </div>
          <QuadroPiap piap={piap} />
          <div className="registro__pe">
            <section aria-label={`Escalonamentos do PIAP #${piap.id}`}>
              <h4 className="rotulo">Escalonamentos</h4>
              <CadeiaDeEscalonamento passos={piap.escalonamentos} />
            </section>
          </div>
        </li>
      ))}
    </ul>
  );
}
