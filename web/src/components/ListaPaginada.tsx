import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { PaginaLista } from '../api/contrato';
import { formatarNumero, pluralizar } from '../lib/formatar';
import { OPCOES_DE_LIMITE } from '../lib/opcoes-de-filtro';
import {
  anteriorVoltaAoInicio,
  faixaDeItens,
  lerLimite,
  numeroDaPagina,
  paginaAnterior,
  proximaPagina,
  type FaixaDeItens,
  type Paginacao,
} from '../lib/paginacao';
import { Selecao } from './Campos';
import { Carregando, Falha, FalhaAoAtualizar, Vazio, type FormaDoEsqueleto } from './Estados';

const ITENS_PARA_CONTROLES_NO_TOPO = 6;

interface Props<T extends { id: number }> {
  consulta: UseQueryResult<PaginaLista<T>>;
  paginacao: Paginacao;
  aoPaginar: (paginacao: Paginacao) => void;
  rotuloCarregando: string;
  forma: FormaDoEsqueleto;
  cabecalho?: ReactNode;
  vazio: ReactNode;
  substantivo: [singular: string, plural: string];
  classeDaLista: string;
  classeDoItem: string;
  children: (item: T) => ReactNode;
}

function textoDaSituacao(
  numero: number,
  itens: number,
  faixa: FaixaDeItens | undefined,
  [singular, plural]: [string, string],
): string {
  const pagina = `Página ${formatarNumero(numero)}`;
  if (itens === 0) return `${pagina} · sem ${plural}`;
  if (faixa === undefined) return `${pagina} · ${pluralizar(itens, singular, plural)}`;
  if (faixa.inicio === faixa.fim) return `${pagina} · ${singular} ${formatarNumero(faixa.inicio)}`;

  return `${pagina} · ${plural} ${formatarNumero(faixa.inicio)}–${formatarNumero(faixa.fim)}`;
}

export function ListaPaginada<T extends { id: number }>({
  consulta,
  paginacao,
  aoPaginar,
  rotuloCarregando,
  forma,
  cabecalho,
  vazio,
  substantivo,
  classeDaLista,
  classeDoItem,
  children,
}: Props<T>) {
  const { data, error, isPending, isPlaceholderData } = consulta;
  const idDoTitulo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const anuncio = useRef<HTMLParagraphElement>(null);
  const focoPendente = useRef(false);
  const ultimaPagina = useRef<string | undefined>(undefined);

  const numero = numeroDaPagina(paginacao);
  const pronta = data !== undefined && !isPlaceholderData;
  const itens = data?.itens ?? [];
  const proximoCursor = pronta ? data.proximo_cursor : null;
  const situacao = pronta
    ? textoDaSituacao(
        numero,
        itens.length,
        faixaDeItens(paginacao, itens.length, proximoCursor !== null),
        substantivo,
      )
    : `Página ${formatarNumero(numero)} · carregando…`;
  const chaveDaPagina = `${String(paginacao.limite)}:${String(paginacao.pagina?.cursor)}`;

  useEffect(() => {
    if (!pronta) return;
    const anterior = ultimaPagina.current;
    ultimaPagina.current = chaveDaPagina;

    if (focoPendente.current) {
      focoPendente.current = false;
      titulo.current?.focus();
      return;
    }

    if (anterior !== undefined && anterior !== chaveDaPagina && anuncio.current !== null) {
      anuncio.current.textContent = situacao;
    }
  }, [pronta, chaveDaPagina, situacao]);

  if (isPending) return <Carregando rotulo={rotuloCarregando} forma={forma} />;

  const tentarNovamente = () => void consulta.refetch();
  const voltarAoInicio = () => aoPaginar({ limite: paginacao.limite });

  if (data === undefined) {
    return (
      <Falha erro={error} aoTentarNovamente={tentarNovamente}>
        {numero > 1 && (
          <button type="button" className="botao botao--fio" onClick={voltarAoInicio}>
            Voltar à primeira página
          </button>
        )}
      </Falha>
    );
  }

  const irPara = (destino: Paginacao) => {
    focoPendente.current = true;
    aoPaginar(destino);
  };
  const passos = {
    paginacao,
    bloqueado: isPlaceholderData,
    proximoCursor,
    itensNaPagina: itens.length,
    irPara,
  };
  const plural = substantivo[1];

  return (
    <div className="lista-paginada" aria-busy={isPlaceholderData}>
      <FalhaAoAtualizar erro={error} aoTentarNovamente={tentarNovamente} />

      <div className="lista-paginada__topo">
        <h2 id={idDoTitulo} ref={titulo} tabIndex={-1} className="lista-paginada__situacao">
          {situacao}
        </h2>
        {itens.length >= ITENS_PARA_CONTROLES_NO_TOPO && (
          <nav
            className="paginacao paginacao--topo"
            aria-label={`Páginas de ${plural}, topo da lista`}
          >
            <Passos {...passos} compacto />
          </nav>
        )}
      </div>
      <p className="lista-paginada__anuncio visually-hidden" role="status" ref={anuncio} />

      {itens.length === 0 ? (
        numero === 1 ? (
          vazio
        ) : (
          <Vazio titulo="Fim da lista">{`Não há ${plural} depois do último item visto.`}</Vazio>
        )
      ) : (
        <>
          {cabecalho}
          <ul className={classeDaLista} aria-labelledby={idDoTitulo}>
            {itens.map((item) => (
              <li key={item.id} className={classeDoItem}>
                {children(item)}
              </li>
            ))}
          </ul>
        </>
      )}

      <nav className="paginacao" aria-label={`Páginas de ${plural}`}>
        <Passos {...passos} />
        <Selecao
          rotulo="Itens por página"
          valor={paginacao.limite === undefined ? '' : String(paginacao.limite)}
          opcoes={OPCOES_DE_LIMITE}
          aoMudar={(valor) => aoPaginar({ limite: lerLimite(valor) })}
        />
      </nav>
    </div>
  );
}

interface PropsPassos {
  paginacao: Paginacao;
  bloqueado: boolean;
  proximoCursor: number | null;
  itensNaPagina: number;
  irPara: (paginacao: Paginacao) => void;
  compacto?: boolean;
}

function Passos({
  paginacao,
  bloqueado,
  proximoCursor,
  itensNaPagina,
  irPara,
  compacto = false,
}: PropsPassos) {
  const numero = numeroDaPagina(paginacao);
  const voltaAoInicio = anteriorVoltaAoInicio(paginacao);
  const semAnterior = bloqueado || numero === 1;
  const semProxima = bloqueado || proximoCursor === null;

  return (
    <div className="paginacao__passos" data-compacto={compacto}>
      <button
        type="button"
        className="paginacao__botao"
        aria-disabled={semAnterior}
        title={
          voltaAoInicio ? 'Este link não guarda as páginas anteriores: volta à página 1' : undefined
        }
        onClick={() => {
          if (!semAnterior) irPara(paginaAnterior(paginacao));
        }}
      >
        <span className="paginacao__seta" aria-hidden="true">
          ←
        </span>
        {voltaAoInicio ? 'Início' : 'Anterior'}
      </button>
      {!compacto && (
        <p className="paginacao__numero">
          <span className="paginacao__rotulo">Página</span>
          <span className="dado">{formatarNumero(numero)}</span>
        </p>
      )}
      <button
        type="button"
        className="paginacao__botao"
        aria-disabled={semProxima}
        onClick={() => {
          if (!semProxima) irPara(proximaPagina(paginacao, proximoCursor, itensNaPagina));
        }}
      >
        Próxima
        <span className="paginacao__seta" aria-hidden="true">
          →
        </span>
      </button>
    </div>
  );
}
