import { NIVEIS, type FiltroReunioes, type ReuniaoListada } from '../api/contrato';
import { BarraDeFiltros, CampoPlanta, Selecao } from '../components/Campos';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { Marcador, Nivel, Selo } from '../components/Selo';
import { useReunioes } from '../lib/consultas';
import { lerNivel, lerTurno } from '../lib/filtros';
import {
  formatarData,
  formatarDuracao,
  formatarHora,
  formatarNumero,
  pluralizar,
  textoOuVazio,
} from '../lib/formatar';
import { Elo, navegar } from '../lib/navegacao';
import { rotuloNivelAlerta, rotuloStatus, rotuloStatusTempo } from '../lib/rotulos';

const OPCOES_NIVEL = [
  { valor: '', texto: 'Todos' },
  ...NIVEIS.map((nivel) => ({ valor: nivel, texto: nivel })),
];

const OPCOES_TURNO = [
  { valor: '', texto: 'Todos' },
  { valor: 'A', texto: 'A · manhã (6h–14h)' },
  { valor: 'B', texto: 'B · tarde (14h–22h)' },
  { valor: 'C', texto: 'C · noite (22h–6h)' },
];

export function TelaReunioes({ filtro }: { filtro: FiltroReunioes }) {
  const consulta = useReunioes(filtro);
  const filtrar = (mudanca: Partial<FiltroReunioes>) =>
    navegar({ tela: 'reunioes', filtro: { ...filtro, ...mudanca } }, { substituir: true });
  const filtrado = Object.values(filtro).some((valor) => valor !== undefined);

  return (
    <>
      <header className="tela__cabeca">
        <h1>Reuniões de rotina</h1>
        <p className="tela__sub">
          Rituais N1 a N5 com cronômetro, presença, PIAPS e planos em aberto.
        </p>
      </header>

      <BarraDeFiltros
        aoLimpar={
          filtrado
            ? () => filtrar({ plantaId: undefined, nivel: undefined, turno: undefined })
            : undefined
        }
      >
        <CampoPlanta valor={filtro.plantaId} aoMudar={(plantaId) => filtrar({ plantaId })} />
        <Selecao
          rotulo="Nível"
          valor={filtro.nivel ?? ''}
          opcoes={OPCOES_NIVEL}
          aoMudar={(valor) => filtrar({ nivel: lerNivel(valor) })}
        />
        <Selecao
          rotulo="Turno"
          valor={filtro.turno ?? ''}
          opcoes={OPCOES_TURNO}
          aoMudar={(valor) => filtrar({ turno: lerTurno(valor) })}
        />
      </BarraDeFiltros>

      <ListaPaginada
        consulta={consulta}
        rotuloCarregando="Carregando reuniões"
        substantivo={['reunião exibida', 'reuniões exibidas']}
        vazio={
          <Vazio titulo="Nenhuma reunião com esses filtros">
            Ajuste a planta, o nível ou o turno.
          </Vazio>
        }
      >
        {(reunioes) => (
          <ul className="cartoes cartoes--grade">
            {reunioes.map((reuniao) => (
              <CartaoReuniao key={reuniao.id} reuniao={reuniao} />
            ))}
          </ul>
        )}
      </ListaPaginada>
    </>
  );
}

function CartaoReuniao({ reuniao }: { reuniao: ReuniaoListada }) {
  return (
    <li className="cartao cartao--clicavel">
      <div className="cartao__topo">
        <Nivel nivel={reuniao.nivel} />
        <h2 className="cartao__titulo">
          <Elo para={{ tela: 'resumo', reuniaoId: reuniao.id }} className="cartao__elo">
            Reunião #{reuniao.id}
          </Elo>
        </h2>
        <Selo rotulo={rotuloStatus(reuniao.status)} contexto="Status" />
        {reuniao.nivel_alerta !== undefined && (
          <Selo rotulo={rotuloNivelAlerta(reuniao.nivel_alerta)} />
        )}
      </div>

      <p className="cartao__meta">
        <span>{textoOuVazio(reuniao.planta_nome)}</span>
        <span className="tnum">
          {formatarData(reuniao.data_reuniao)} · {reuniao.dia_semana} ·{' '}
          {formatarHora(reuniao.inicio)}–{formatarHora(reuniao.fim)}
        </span>
      </p>

      <dl className="metricas">
        <div className="metrica">
          <dt>Cronômetro</dt>
          <dd>
            <span className="tnum">{formatarDuracao(reuniao.campo_timer_segundos)}</span>
            {reuniao.status_tempo !== undefined && (
              <Selo rotulo={rotuloStatusTempo(reuniao.status_tempo)} contexto="Tempo" />
            )}
          </dd>
        </div>
        <div className="metrica">
          <dt>Presença</dt>
          <dd className="tnum">
            {formatarNumero(reuniao.total_presentes)}/{formatarNumero(reuniao.total_participantes)}
            {reuniao.total_lideres_presentes !== undefined && (
              <span className="metrica__extra">
                {pluralizar(reuniao.total_lideres_presentes, 'líder', 'líderes')}
              </span>
            )}
          </dd>
        </div>
        <div className="metrica">
          <dt>PIAPS</dt>
          <dd className="tnum">
            {formatarNumero(reuniao.total_piaps)}
            {reuniao.total_top3 !== undefined && reuniao.total_top3 > 0 && (
              <Marcador>{`${formatarNumero(reuniao.total_top3)} top 3`}</Marcador>
            )}
          </dd>
        </div>
        <div className="metrica">
          <dt>Planos em aberto</dt>
          <dd className="tnum">
            {formatarNumero(reuniao.total_planos_abertos)}
            {reuniao.total_planos_vermelhos !== undefined && reuniao.total_planos_vermelhos > 0 && (
              <Marcador>
                {pluralizar(reuniao.total_planos_vermelhos, 'vermelho', 'vermelhos')}
              </Marcador>
            )}
          </dd>
        </div>
      </dl>
    </li>
  );
}
