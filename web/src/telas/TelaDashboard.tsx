import type { Dashboard, KpiMedido, Snapshot } from '../api/contrato';
import { BarraDeFiltros, CampoPlanta, Selecao } from '../components/Campos';
import { Carregando, Falha, FalhaAoAtualizar, Vazio } from '../components/Estados';
import { GraficoSerie } from '../components/GraficoSerie';
import { Medicao } from '../components/Medicao';
import { Marcador, Selo } from '../components/Selo';
import { useDashboard } from '../lib/consultas';
import { DIAS_MAXIMO, DIAS_PADRAO, lerDias } from '../lib/filtros';
import { formatarData, formatarDataCurta, formatarValor } from '../lib/formatar';
import { navegar } from '../lib/navegacao';
import { KPIS, lerKpis, snapshotMaisRecente, type LeituraKpi } from '../lib/painel';
import { rotuloSaude, rotuloSemaforo, rotuloTendencia, textoDoPeriodo } from '../lib/rotulos';

const JANELAS = [1, 5, DIAS_PADRAO, 15, 20, DIAS_MAXIMO];

function opcoesDeJanela(dias: number) {
  const valores = JANELAS.includes(dias) ? JANELAS : [...JANELAS, dias].sort((a, b) => a - b);

  return valores.map((valor) => ({
    valor: String(valor),
    texto: valor === 1 ? 'Último snapshot' : `Últimos ${valor} snapshots`,
  }));
}

export function TelaDashboard({ plantaId, dias }: { plantaId: number; dias: number }) {
  const consulta = useDashboard(plantaId, dias);
  const ir = (mudanca: { plantaId?: number; dias?: number }) =>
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
          valor={String(dias)}
          opcoes={opcoesDeJanela(dias)}
          aoMudar={(valor) => ir({ dias: lerDias(valor) })}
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
  const recente = snapshotMaisRecente(dashboard.snapshots);
  if (recente === undefined) {
    return (
      <Vazio titulo="Nenhum snapshot para esta planta">A planta ainda não tem apurações.</Vazio>
    );
  }

  return (
    <div className="painel" aria-busy={atualizando} data-atualizando={atualizando}>
      <dl className="metricas metricas--destaque">
        <div className="metrica">
          <dt>Saúde operacional</dt>
          <dd>
            <Selo rotulo={rotuloSaude(dashboard.saude_operacional)} />
          </dd>
        </div>
        <div className="metrica">
          <dt>Tendência ({formatarDataCurta(recente.periodo)})</dt>
          <dd>
            <Selo rotulo={rotuloTendencia(recente.tendencia)} />
          </dd>
        </div>
        <div className="metrica">
          <dt>Janela</dt>
          <dd className="tnum">
            {dashboard.snapshots.length} snapshot{dashboard.snapshots.length === 1 ? '' : 's'}
          </dd>
        </div>
      </dl>

      <ul className="kpis">
        {lerKpis(dashboard.snapshots).map((leitura) => (
          <CartaoKpi key={leitura.definicao.chave} leitura={leitura} />
        ))}
      </ul>

      <section className="secao" aria-labelledby="snapshots-titulo">
        <h2 className="secao__titulo" id="snapshots-titulo">
          Snapshots <span className="secao__contagem tnum">{dashboard.snapshots.length}</span>
        </h2>
        <p className="dica">Abra um período para ver as medições que compõem o snapshot.</p>
        <ul className="snapshots">
          {dashboard.snapshots.map((snapshot) => (
            <LinhaSnapshot key={snapshot.id} snapshot={snapshot} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function CartaoKpi({ leitura }: { leitura: LeituraKpi }) {
  const { definicao, ultimaMedicao } = leitura;
  const unidade = ultimaMedicao?.unidade ?? '%';

  return (
    <li className="kpi">
      <div className="kpi__topo">
        <h2 className="kpi__nome">{definicao.nome}</h2>
        <span className="dica">
          {definicao.maiorEhMelhor ? 'maior é melhor' : 'menor é melhor'}
        </span>
      </div>
      <p className="kpi__valor tnum">{formatarValor(leitura.valorAtual, unidade)}</p>
      <p className="dica">Snapshot de {formatarData(leitura.periodoAtual)}</p>

      {ultimaMedicao === undefined ? (
        <p className="dica">Sem medição na janela.</p>
      ) : (
        <MedicaoKpi medicao={ultimaMedicao} />
      )}

      <GraficoSerie
        titulo={definicao.nome}
        serie={leitura.serie}
        unidade={unidade}
        meta={ultimaMedicao?.meta}
      />
    </li>
  );
}

function MedicaoKpi({ medicao }: { medicao: KpiMedido }) {
  return (
    <div className="kpi__medicao">
      <Selo rotulo={rotuloSemaforo(medicao.semaforo)} contexto="Semáforo" />
      <dl className="kpi__numeros">
        <div>
          <dt>Efetivo</dt>
          <dd className="tnum">{formatarValor(medicao.valor_efetivo, medicao.unidade)}</dd>
        </div>
        <div>
          <dt>Meta {textoDoPeriodo(medicao.tipo_periodo)}</dt>
          <dd className="tnum">{formatarValor(medicao.meta, medicao.unidade)}</dd>
        </div>
        <div>
          <dt>Acumulado</dt>
          <dd className="tnum">{formatarValor(medicao.acumulado, medicao.unidade)}</dd>
        </div>
      </dl>
      {medicao.override_valor !== null && (
        <p className="kpi__override">
          <Marcador>Override</Marcador> real {formatarValor(medicao.real, medicao.unidade)}{' '}
          substituído por {formatarValor(medicao.override_valor, medicao.unidade)}
        </p>
      )}
    </div>
  );
}

function LinhaSnapshot({ snapshot }: { snapshot: Snapshot }) {
  return (
    <li>
      <details className="snapshot">
        <summary className="snapshot__resumo">
          <span className="snapshot__periodo tnum">{formatarData(snapshot.periodo)}</span>
          {KPIS.map((kpi) => (
            <span key={kpi.chave} className="snapshot__valor tnum">
              <span className="snapshot__rotulo">{kpi.nome}</span>
              {formatarValor(snapshot[kpi.chave], '%')}
            </span>
          ))}
          <span className="snapshot__sinais">
            <Selo rotulo={rotuloTendencia(snapshot.tendencia)} contexto="Tendência" />
            {snapshot.recalculado && <Marcador>Recalculado</Marcador>}
          </span>
        </summary>
        <MedicoesDoSnapshot medicoes={snapshot.kpis} />
      </details>
    </li>
  );
}

function MedicoesDoSnapshot({ medicoes }: { medicoes: KpiMedido[] }) {
  if (medicoes.length === 0) return <p className="dica">Nenhuma medição registrada no dia.</p>;

  return (
    <div className="tabela-rolavel" tabIndex={0} role="region" aria-label="Medições do snapshot">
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
