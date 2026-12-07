import type { Dashboard, KpiMedido, Snapshot } from '../api/contrato';
import { BarraDeFiltros, CampoPlanta, Selecao } from '../components/Campos';
import { Carregando, Falha, FalhaAoAtualizar, Vazio } from '../components/Estados';
import { GraficoSerie } from '../components/GraficoSerie';
import { Medicao } from '../components/Medicao';
import { Marcador, Selo } from '../components/Selo';
import { useDashboard } from '../lib/consultas';
import { lerJanela } from '../lib/filtros';
import { formatarData, formatarValor, pluralizar } from '../lib/formatar';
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

  return (
    <>
      <header className="tela__cabeca">
        <h1>Dashboard da planta</h1>
        <p className="tela__sub">
          {consulta.data === undefined || consulta.isPlaceholderData
            ? `Planta #${plantaId}`
            : `${consulta.data.planta.nome} (${consulta.data.planta.codigo})`}
        </p>
        <Medicao medicao={consulta.isPlaceholderData ? undefined : consulta.data} />
      </header>

      <BarraDeFiltros>
        <CampoPlanta
          valor={plantaId}
          obrigatorio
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

      {consulta.isPending ? (
        <Carregando rotulo="Carregando dashboard" linhas={4} />
      ) : consulta.data === undefined ? (
        <Falha
          erro={consulta.error}
          titulo="Não foi possível carregar o dashboard"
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
      <dl className="metricas metricas--destaque">
        <div className="metrica">
          <dt>Saúde operacional da janela</dt>
          <dd>
            <Selo rotulo={rotuloSaude(dashboard.saude_operacional)} />
          </dd>
        </div>
        <div className="metrica">
          <dt>Janela</dt>
          <dd className="tnum">
            {pluralizar(dashboard.snapshots.length, 'snapshot', 'snapshots')}
          </dd>
        </div>
      </dl>

      <SnapshotMaisRecente snapshot={recente} snapshots={dashboard.snapshots} />
      <MedicoesPorDia dias={medicoesPorDia(dashboard.snapshots)} />
      <SnapshotsDaJanela snapshots={dashboard.snapshots} />
    </div>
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
    <section className="secao" aria-labelledby="snapshot-recente-titulo">
      <div className="secao__cabeca">
        <h2 className="secao__titulo" id="snapshot-recente-titulo">
          Snapshot mais recente
        </h2>
        <p className="secao__origem tnum">
          Snapshot #{snapshot.id} · {formatarData(snapshot.periodo)}
        </p>
        <Selo rotulo={rotuloTendencia(snapshot.tendencia)} contexto="Tendência" />
        {snapshot.recalculado && <Marcador>Recalculado</Marcador>}
      </div>
      <p className="dica">
        Valores consolidados no snapshot. O gráfico mostra o mesmo campo em cada snapshot da janela,
        do mais antigo ao mais recente. Semáforo e meta são das medições, logo abaixo.
      </p>
      <ul className="kpis">
        {lerKpis(snapshots).map((leitura) => (
          <CartaoKpi key={leitura.definicao.chave} leitura={leitura} />
        ))}
      </ul>
    </section>
  );
}

function CartaoKpi({ leitura }: { leitura: LeituraKpi }) {
  const { definicao } = leitura;
  const idTitulo = `kpi-${definicao.chave}`;

  return (
    <li className="kpi" aria-labelledby={idTitulo}>
      <h3 className="kpi__nome" id={idTitulo}>
        {definicao.nome}
      </h3>
      <p className="kpi__valor tnum">{formatarValor(leitura.valorAtual, UNIDADE_DO_SNAPSHOT)}</p>
      <GraficoSerie titulo={definicao.nome} serie={leitura.serie} unidade={UNIDADE_DO_SNAPSHOT} />
    </li>
  );
}

function MedicoesPorDia({ dias }: { dias: MedicoesDoDia[] }) {
  return (
    <section className="secao" aria-labelledby="medicoes-titulo">
      <h2 className="secao__titulo" id="medicoes-titulo">
        Medições por dia <span className="secao__contagem tnum">{dias.length}</span>
      </h2>
      <p className="dica">
        Medições de indicador registradas no dia de cada snapshot, com efetivo, meta e semáforo
        calculados pela API. Como no legado, vêm até 8 por dia, então nem todo indicador aparece
        todo dia.
      </p>
      <ul className="dias">
        {dias.map((dia, indice) => (
          <li key={dia.periodo}>
            <details className="dia" open={indice === 0}>
              <summary className="dia__resumo">
                <span className="tnum">{formatarData(dia.periodo)}</span>
                <span className="dica">
                  {pluralizar(dia.medicoes.length, 'medição', 'medições')}
                </span>
              </summary>
              <TabelaDeMedicoes periodo={dia.periodo} medicoes={dia.medicoes} />
            </details>
          </li>
        ))}
      </ul>
    </section>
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
              <td className="num tnum">{formatarValor(medicao.real, medicao.unidade)}</td>
              <td className="num tnum">
                {medicao.override_valor === null
                  ? '—'
                  : formatarValor(medicao.override_valor, medicao.unidade)}
              </td>
              <td className="num tnum">{formatarValor(medicao.valor_efetivo, medicao.unidade)}</td>
              <td className="num tnum">{formatarValor(medicao.acumulado, medicao.unidade)}</td>
              <td className="num tnum">
                {formatarValor(medicao.meta, medicao.unidade)}
                <span className="dica"> {textoDoPeriodo(medicao.tipo_periodo)}</span>
              </td>
              <td>{medicao.origem}</td>
              <td>
                <Selo rotulo={rotuloSemaforo(medicao.semaforo)} contexto="Semáforo" />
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
    <section className="secao" aria-labelledby="snapshots-titulo">
      <h2 className="secao__titulo" id="snapshots-titulo">
        Snapshots da janela <span className="secao__contagem tnum">{snapshots.length}</span>
      </h2>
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
                <th scope="row" className="tnum">
                  #{snapshot.id}
                  {snapshot.recalculado && (
                    <>
                      {' '}
                      <Marcador>Recalculado</Marcador>
                    </>
                  )}
                </th>
                <td className="tnum">{formatarData(snapshot.periodo)}</td>
                {CAMPOS_DO_SNAPSHOT.map((campo) => (
                  <td key={campo.chave} className="num tnum">
                    {formatarValor(snapshot[campo.chave], UNIDADE_DO_SNAPSHOT)}
                  </td>
                ))}
                <td>
                  <Selo rotulo={rotuloTendencia(snapshot.tendencia)} contexto="Tendência" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
