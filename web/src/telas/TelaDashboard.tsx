import type { Dashboard, KpiMedido, Snapshot } from '../api/contrato';
import { CabecaDaTela } from '../components/CabecaDaTela';
import { BarraDeFiltros, CampoPlanta, Selecao } from '../components/Campos';
import { Carregando, Falha, FalhaAoAtualizar, Vazio } from '../components/Estados';
import { GraficoSerie } from '../components/GraficoSerie';
import { Secao } from '../components/Secao';
import { Glifo, Marcador, Sinal } from '../components/Sinal';
import { useDashboard } from '../lib/consultas';
import { lerJanela } from '../lib/filtros';
import {
  formatarData,
  formatarDataCurta,
  formatarNumero,
  formatarValor,
  pluralizar,
} from '../lib/formatar';
import { navegar } from '../lib/navegacao';
import { OPCOES_DE_JANELA } from '../lib/opcoes-de-filtro';
import {
  CAMPOS_DO_SNAPSHOT,
  UNIDADE_DO_SNAPSHOT,
  lerKpis,
  medicoesPorDia,
  type LeituraKpi,
  type MedicoesDoDia,
} from '../lib/painel';
import { rotuloSaude, rotuloSemaforo, rotuloTendencia, textoDoPeriodo } from '../lib/rotulos';

export function TelaDashboard({ plantaId, dias }: { plantaId: number; dias: number | undefined }) {
  const consulta = useDashboard(plantaId, dias);
  const ir = (mudanca: { plantaId?: number; dias?: number | undefined }) =>
    navegar({ tela: 'dashboard', plantaId, dias, ...mudanca }, { substituir: true });
  const atual = consulta.isPlaceholderData ? undefined : consulta.data;

  return (
    <>
      <CabecaDaTela
        sobretitulo="Painel da planta"
        titulo={
          atual === undefined ? (
            `Planta #${plantaId}`
          ) : (
            <>
              {atual.planta.nome} <span className="cabeca__codigo dado">{atual.planta.codigo}</span>
            </>
          )
        }
        pergunta="A planta está estável na janela, ou o desvio já pede escalonar?"
        medicao={atual}
      >
        <BarraDeFiltros>
          <CampoPlanta
            valor={plantaId}
            obrigatorio
            nomeResolvido={
              atual === undefined ? undefined : `${atual.planta.codigo} · ${atual.planta.nome}`
            }
            aoMudar={(novo) => {
              if (novo !== undefined) ir({ plantaId: novo });
            }}
          />
          <Selecao
            rotulo="Janela"
            valor={dias === undefined ? '' : String(dias)}
            opcoes={OPCOES_DE_JANELA}
            aoMudar={(valor) => ir({ dias: lerJanela(valor) })}
          />
        </BarraDeFiltros>
      </CabecaDaTela>

      {consulta.isPending ? (
        <Carregando rotulo="Carregando o painel da planta" forma="painel" />
      ) : consulta.data === undefined ? (
        <Falha
          erro={consulta.error}
          titulo="Não foi possível carregar o painel"
          aoTentarNovamente={() => void consulta.refetch()}
        />
      ) : (
        <>
          <FalhaAoAtualizar
            erro={consulta.error}
            aoTentarNovamente={() => void consulta.refetch()}
          />
          <Painel dashboard={consulta.data} atualizando={consulta.isPlaceholderData} />
        </>
      )}
    </>
  );
}

function Painel({ dashboard, atualizando }: { dashboard: Dashboard; atualizando: boolean }) {
  const [recente] = dashboard.snapshots;
  if (recente === undefined) {
    return (
      <Vazio titulo="Nenhum snapshot para esta planta">A planta ainda não tem apurações.</Vazio>
    );
  }

  return (
    <div className="painel" aria-busy={atualizando} data-atualizando={atualizando}>
      <Andon dashboard={dashboard} />
      <SnapshotMaisRecente snapshot={recente} snapshots={dashboard.snapshots} />
      <MedicoesPorDia dias={medicoesPorDia(dashboard.snapshots)} />
      <SnapshotsDaJanela snapshots={dashboard.snapshots} />
    </div>
  );
}

function Andon({ dashboard }: { dashboard: Dashboard }) {
  const saude = rotuloSaude(dashboard.saude_operacional);
  const { snapshots } = dashboard;
  const maisAntigo = snapshots.at(-1);
  const maisRecente = snapshots[0];

  return (
    <section className="andon" data-tom={saude.tom} aria-labelledby="andon-titulo">
      <div className="andon__sinal">
        <Glifo glifo={saude.glifo} />
      </div>
      <div className="andon__estado">
        <h2 className="andon__rotulo" id="andon-titulo">
          Saúde operacional da janela
        </h2>
        <p className="andon__texto">{saude.texto}</p>
      </div>
      <dl className="andon__janela">
        <div>
          <dt>Janela</dt>
          <dd className="dado">{pluralizar(snapshots.length, 'snapshot', 'snapshots')}</dd>
        </div>
        {maisAntigo !== undefined && maisRecente !== undefined && (
          <div>
            <dt>Período</dt>
            <dd className="dado">
              {formatarDataCurta(maisAntigo.periodo)} → {formatarDataCurta(maisRecente.periodo)}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function SnapshotMaisRecente({
  snapshot,
  snapshots,
}: {
  snapshot: Snapshot;
  snapshots: readonly Snapshot[];
}) {
  return (
    <Secao
      titulo="Snapshot mais recente"
      nota={`Snapshot #${snapshot.id} · ${formatarData(snapshot.periodo)}`}
    >
      <div className="painel__contexto">
        <Sinal rotulo={rotuloTendencia(snapshot.tendencia)} contexto="Tendência" />
        {snapshot.recalculado && <Marcador>Recalculado</Marcador>}
        <p className="dica">
          Valor consolidado no snapshot; a linha é o mesmo campo em cada snapshot da janela, do mais
          antigo ao mais recente. Meta e semáforo são das medições, logo abaixo.
        </p>
      </div>
      <ul className="mostradores">
        {lerKpis(snapshots).map((leitura) => (
          <Mostrador key={leitura.definicao.chave} leitura={leitura} />
        ))}
      </ul>
    </Secao>
  );
}

function Mostrador({ leitura }: { leitura: LeituraKpi }) {
  const { definicao } = leitura;
  const idTitulo = `kpi-${definicao.chave}`;
  const valor = formatarValor(leitura.valorAtual, '');

  return (
    <li className="mostrador" aria-labelledby={idTitulo}>
      <h3 className="mostrador__nome" id={idTitulo}>
        {definicao.nome}
      </h3>
      <p className="mostrador__valor">
        {valor}
        <span className="mostrador__unidade">{UNIDADE_DO_SNAPSHOT}</span>
      </p>
      <GraficoSerie titulo={definicao.nome} serie={leitura.serie} unidade={UNIDADE_DO_SNAPSHOT} />
    </li>
  );
}

function MedicoesPorDia({ dias }: { dias: MedicoesDoDia[] }) {
  return (
    <Secao
      titulo="Medições por dia"
      contagem={dias.length}
      nota="Efetivo, meta e semáforo calculados pela API. Como no legado, vêm até 8 por dia."
    >
      <ul className="dias">
        {dias.map((dia, indice) => (
          <li key={dia.periodo}>
            <details className="dia" open={indice === 0}>
              <summary className="dia__resumo">
                <span className="dado dia__data">{formatarData(dia.periodo)}</span>
                <span className="dia__contagem">
                  {pluralizar(dia.medicoes.length, 'medição', 'medições')}
                </span>
                <ContagemDeSemaforos medicoes={dia.medicoes} />
              </summary>
              <TabelaDeMedicoes periodo={dia.periodo} medicoes={dia.medicoes} />
            </details>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

function ContagemDeSemaforos({ medicoes }: { medicoes: KpiMedido[] }) {
  const contagem = (codigo: string) =>
    medicoes.filter((medicao) => medicao.semaforo === codigo).length;

  return (
    <span className="dia__semaforos">
      {(['VERDE', 'AMARELO', 'VERMELHO'] as const).map((codigo) => {
        const rotulo = rotuloSemaforo(codigo);
        return (
          <span key={codigo} className="dia__semaforo" data-tom={rotulo.tom}>
            <Glifo glifo={rotulo.glifo} />
            <span className="dado">{formatarNumero(contagem(codigo))}</span>
            <span className="visually-hidden"> {rotulo.texto}</span>
          </span>
        );
      })}
    </span>
  );
}

function TabelaDeMedicoes({ periodo, medicoes }: { periodo: string; medicoes: KpiMedido[] }) {
  if (medicoes.length === 0) return <p className="dica">Nenhuma medição registrada no dia.</p>;

  return (
    <div
      className="tabela-rolavel"
      tabIndex={0}
      role="region"
      aria-label={`Medições de ${formatarData(periodo)}`}
    >
      <table className="tabela">
        <thead>
          <tr>
            <th scope="col">Indicador</th>
            <th scope="col" className="num">
              Real
            </th>
            <th scope="col" className="num">
              Override
            </th>
            <th scope="col" className="num">
              Efetivo
            </th>
            <th scope="col" className="num">
              Acumulado
            </th>
            <th scope="col" className="num">
              Meta
            </th>
            <th scope="col">Origem</th>
            <th scope="col">Semáforo</th>
          </tr>
        </thead>
        <tbody>
          {medicoes.map((medicao) => (
            <tr key={medicao.medicao_id}>
              <th scope="row">{medicao.nome}</th>
              <td className="num dado">{formatarValor(medicao.real, medicao.unidade)}</td>
              <td className="num dado">
                {medicao.override_valor === null
                  ? '—'
                  : formatarValor(medicao.override_valor, medicao.unidade)}
              </td>
              <td className="num dado tabela__forte">
                {formatarValor(medicao.valor_efetivo, medicao.unidade)}
              </td>
              <td className="num dado">{formatarValor(medicao.acumulado, medicao.unidade)}</td>
              <td className="num dado">
                {formatarValor(medicao.meta, medicao.unidade)}
                <span className="tabela__nota">{textoDoPeriodo(medicao.tipo_periodo)}</span>
              </td>
              <td className="tabela__codigo">{medicao.origem}</td>
              <td>
                <Sinal rotulo={rotuloSemaforo(medicao.semaforo)} contexto="Semáforo" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SnapshotsDaJanela({ snapshots }: { snapshots: readonly Snapshot[] }) {
  return (
    <Secao titulo="Snapshots da janela" contagem={snapshots.length}>
      <div
        className="tabela-rolavel"
        tabIndex={0}
        role="region"
        aria-label="Tabela de snapshots da janela"
      >
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Snapshot</th>
              <th scope="col">Período</th>
              {CAMPOS_DO_SNAPSHOT.map((campo) => (
                <th key={campo.chave} scope="col" className="num">
                  {campo.nome}
                </th>
              ))}
              <th scope="col">Tendência</th>
            </tr>
          </thead>
          <tbody>
            {snapshots.map((snapshot) => (
              <tr key={snapshot.id}>
                <th scope="row" className="dado">
                  #{snapshot.id}
                  {snapshot.recalculado && (
                    <>
                      {' '}
                      <Marcador>Recalculado</Marcador>
                    </>
                  )}
                </th>
                <td className="dado">{formatarData(snapshot.periodo)}</td>
                {CAMPOS_DO_SNAPSHOT.map((campo) => (
                  <td key={campo.chave} className="num dado">
                    {formatarValor(snapshot[campo.chave], UNIDADE_DO_SNAPSHOT)}
                  </td>
                ))}
                <td>
                  <Sinal rotulo={rotuloTendencia(snapshot.tendencia)} contexto="Tendência" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Secao>
  );
}
