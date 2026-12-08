import type { Paginacao } from '../lib/paginacao';
import type { ReactNode } from 'react';
import type { FiltroReunioes, ReuniaoListada } from '../api/contrato';
import { CabecaDaTela } from '../components/CabecaDaTela';
import { BarraDeFiltros, CampoPlanta, Selecao } from '../components/Campos';
import { Cronometro } from '../components/Cronometro';
import { Vazio } from '../components/Estados';
import { ListaPaginada } from '../components/ListaPaginada';
import { IndicadorDeNivel } from '../components/Marca';
import { Glifo, SinalDeDesvio } from '../components/Sinal';
import { useReunioes } from '../lib/consultas';
import { OPCOES_DE_NIVEL, OPCOES_DE_TURNO, comOpcaoTodos, lerOpcao } from '../lib/opcoes-de-filtro';
import {
  formatarData,
  formatarHora,
  formatarNumero,
  pluralizar,
  textoOuVazio,
} from '../lib/formatar';
import { Elo, navegar } from '../lib/navegacao';
import type { ListaDeReunioes } from '../lib/rotas';
import { rotuloNivelAlerta, rotuloStatus, rotuloStatusTempo } from '../lib/rotulos';

const OPCOES_NIVEL = comOpcaoTodos(OPCOES_DE_NIVEL);
const OPCOES_TURNO = comOpcaoTodos(OPCOES_DE_TURNO);

const COLUNAS = [
  ['nivel', 'Nível'],
  ['reuniao', 'Reunião'],
  ['status', 'Status'],
  ['crono', 'Cronômetro'],
  ['presenca', 'Presença'],
  ['piaps', 'PIAPS'],
  ['planos', 'Planos abertos'],
  ['alerta', 'Alerta'],
] as const;

export function TelaReunioes({
  filtro,
  paginacao,
}: {
  filtro: FiltroReunioes;
  paginacao: Paginacao;
}) {
  const consulta = useReunioes(filtro, paginacao);
  const paginar = (destino: Paginacao) => navegar({ tela: 'reunioes', filtro, paginacao: destino });
  const filtrar = (mudanca: Partial<FiltroReunioes>, { substituir = false } = {}) =>
    navegar(
      {
        tela: 'reunioes',
        filtro: { ...filtro, ...mudanca },
        paginacao: { limite: paginacao.limite },
      },
      { substituir },
    );
  const filtrado = Object.values(filtro).some((valor) => valor !== undefined);
  const nomeDaPlanta = notaDaPlanta(
    filtro.plantaId,
    paginacao,
    consulta.isPlaceholderData ? undefined : consulta.data?.itens,
  );

  return (
    <>
      <CabecaDaTela
        sobretitulo="Livro de turno"
        titulo="Reuniões de rotina"
        pergunta="Quais rituais estouraram o tempo, deixaram plano vermelho ou subiram o alerta?"
        medicao={consulta.isPlaceholderData ? undefined : consulta.data}
      >
        <BarraDeFiltros
          aoLimpar={
            filtrado
              ? () => filtrar({ plantaId: undefined, nivel: undefined, turno: undefined })
              : undefined
          }
        >
          <CampoPlanta
            valor={filtro.plantaId}
            nomeResolvido={nomeDaPlanta}
            aoMudar={(plantaId, digitado) => filtrar({ plantaId }, { substituir: digitado })}
          />
          <Selecao
            rotulo="Nível"
            valor={filtro.nivel ?? ''}
            opcoes={OPCOES_NIVEL}
            aoMudar={(valor) => filtrar({ nivel: lerOpcao(valor, OPCOES_DE_NIVEL) })}
          />
          <Selecao
            rotulo="Turno"
            valor={filtro.turno ?? ''}
            opcoes={OPCOES_TURNO}
            aoMudar={(valor) => filtrar({ turno: lerOpcao(valor, OPCOES_DE_TURNO) })}
          />
        </BarraDeFiltros>
      </CabecaDaTela>

      <ListaPaginada
        consulta={consulta}
        paginacao={paginacao}
        aoPaginar={paginar}
        rotuloCarregando="Carregando reuniões"
        forma="livro"
        substantivo={['reunião', 'reuniões']}
        cabecalho={
          <div className="livro__cabecalho" aria-hidden="true">
            {COLUNAS.map(([area, texto]) => (
              <span key={area} className={`livro__coluna livro__coluna--${area} rotulo`}>
                {texto}
              </span>
            ))}
          </div>
        }
        vazio={
          <Vazio titulo="Nenhuma reunião com esses filtros">
            Ajuste a planta, o nível ou o turno.
          </Vazio>
        }
        classeDaLista="livro"
        classeDoItem="livro__linha"
      >
        {(reuniao) => <LinhaDaReuniao reuniao={reuniao} origem={{ filtro, paginacao }} />}
      </ListaPaginada>
    </>
  );
}

function notaDaPlanta(
  plantaId: number | undefined,
  paginacao: Paginacao,
  itens: readonly ReuniaoListada[] | undefined,
): string | undefined {
  if (plantaId === undefined || itens === undefined) return undefined;

  const primeira = itens[0];
  if (primeira === undefined) {
    return paginacao.pagina === undefined
      ? `Planta #${plantaId} · nenhum registro nesta lista`
      : undefined;
  }

  return primeira.planta_id === plantaId ? (primeira.planta_nome ?? undefined) : undefined;
}

function Celula({
  area,
  rotulo,
  children,
}: {
  area: (typeof COLUNAS)[number][0];
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <div className={`livro__celula livro__celula--${area}`}>
      <span className="livro__rotulo rotulo">{rotulo}</span>
      {children}
    </div>
  );
}

function LinhaDaReuniao({ reuniao, origem }: { reuniao: ReuniaoListada; origem: ListaDeReunioes }) {
  const vermelhos = reuniao.total_planos_vermelhos;

  return (
    <>
      <div className="livro__celula livro__celula--nivel">
        <IndicadorDeNivel nivel={reuniao.nivel} />
      </div>

      <div className="livro__celula livro__celula--reuniao">
        <p className="livro__planta">{textoOuVazio(reuniao.planta_nome)}</p>
        <p className="livro__quando dado">
          <Elo para={{ tela: 'resumo', reuniaoId: reuniao.id, origem }} className="livro__elo">
            <span className="visually-hidden">Reunião </span>#{reuniao.id}
          </Elo>
          <span aria-hidden="true"> · </span>
          {formatarData(reuniao.data_reuniao)}
          <span className="livro__dia"> {reuniao.dia_semana}</span>
          <span aria-hidden="true"> · </span>
          {formatarHora(reuniao.inicio)}–{formatarHora(reuniao.fim)}
        </p>
      </div>

      <Celula area="status" rotulo="Status">
        <SinalDeDesvio rotulo={rotuloStatus(reuniao.status)} contexto="Status" />
      </Celula>

      <Celula area="crono" rotulo="Cronômetro">
        <Cronometro
          segundos={reuniao.campo_timer_segundos}
          estado={rotuloStatusTempo(reuniao.status_tempo)}
        />
      </Celula>

      <Celula area="presenca" rotulo="Presença">
        <p className="livro__numero dado">
          {formatarNumero(reuniao.total_presentes)}
          <span className="livro__de">/{formatarNumero(reuniao.total_participantes)}</span>
        </p>
        <p className="livro__extra">
          {pluralizar(reuniao.total_lideres_presentes, 'líder', 'líderes')}
        </p>
      </Celula>

      <Celula area="piaps" rotulo="PIAPS">
        <p className="livro__numero dado">{formatarNumero(reuniao.total_piaps)}</p>
        {reuniao.total_top3 > 0 && (
          <p className="livro__extra">{`${formatarNumero(reuniao.total_top3)} top 3`}</p>
        )}
      </Celula>

      <Celula area="planos" rotulo="Planos abertos">
        <p className="livro__numero dado">{formatarNumero(reuniao.total_planos_abertos)}</p>
        {vermelhos > 0 && (
          <p className="livro__extra livro__extra--vermelho">
            <Glifo glifo="losango" />
            {pluralizar(vermelhos, 'vermelho', 'vermelhos')}
          </p>
        )}
      </Celula>

      <Celula area="alerta" rotulo="Alerta">
        <SinalDeDesvio rotulo={rotuloNivelAlerta(reuniao.nivel_alerta)} contexto="Alerta" />
      </Celula>
    </>
  );
}
