import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { PaginaLista } from '../api/contrato';
import { pluralizar } from '../lib/formatar';
import { Carregando, Falha, FalhaAoAtualizar } from './Estados';
import { Medicao } from './Medicao';

interface Props<T> {
  consulta: UseInfiniteQueryResult<InfiniteData<PaginaLista<T>>>;
  rotuloCarregando: string;
  vazio: ReactNode;
  substantivo: [singular: string, plural: string];
  children: (itens: T[]) => ReactNode;
}

export function ListaPaginada<T>({
  consulta,
  rotuloCarregando,
  vazio,
  substantivo,
  children,
}: Props<T>) {
  const { data, error, isPending, isPlaceholderData, hasNextPage, isFetchingNextPage } = consulta;

  if (isPending) return <Carregando rotulo={rotuloCarregando} />;

  const tentarNovamente = () => void consulta.refetch();
  const falhaDaLista = error !== null && !consulta.isFetchNextPageError ? error : null;

  if (falhaDaLista !== null && data === undefined) {
    return <Falha erro={falhaDaLista} aoTentarNovamente={tentarNovamente} />;
  }

  const paginas = data?.pages ?? [];
  const itens = paginas.flatMap((pagina) => pagina.itens);
  const ultima = paginas.at(-1);

  return (
    <div className="lista-paginada" aria-busy={isPlaceholderData}>
      <FalhaAoAtualizar erro={falhaDaLista} aoTentarNovamente={tentarNovamente} />
      <div className="lista-paginada__resumo">
        <p className="dica" aria-live="polite">
          {isPlaceholderData ? 'Atualizando…' : pluralizar(itens.length, ...substantivo)}
        </p>
        <Medicao medicao={ultima} />
      </div>

      {itens.length === 0 ? vazio : children(itens)}

      {consulta.isFetchNextPageError && error !== null && (
        <Falha erro={error} titulo="Não foi possível carregar a próxima página" />
      )}

      {hasNextPage && (
        <div className="lista-paginada__mais">
          <button
            type="button"
            className="botao"
            onClick={() => void consulta.fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
          </button>
        </div>
      )}
    </div>
  );
}
