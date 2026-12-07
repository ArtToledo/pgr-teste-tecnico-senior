import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PaginaLista } from '../api/contrato';
import { pluralizar } from '../lib/formatar';
import { Carregando, Falha, FalhaAoAtualizar } from './Estados';
import { Medicao } from './Medicao';

interface Props<T extends { id: number }> {
  consulta: UseInfiniteQueryResult<InfiniteData<PaginaLista<T>>>;
  rotuloCarregando: string;
  vazio: ReactNode;
  substantivo: [singular: string, plural: string];
  classeDaLista: string;
  classeDoItem: string;
  children: (item: T) => ReactNode;
}

export function ListaPaginada<T extends { id: number }>({
  consulta,
  rotuloCarregando,
  vazio,
  substantivo,
  classeDaLista,
  classeDoItem,
  children,
}: Props<T>) {
  const { data, error, isPending, isPlaceholderData, hasNextPage, isFetchingNextPage } = consulta;
  const paginas = data?.pages ?? [];
  const itens = paginas.flatMap((pagina) => pagina.itens);
  const ultima = paginas.at(-1);

  const primeiroNovo = useRef<HTMLLIElement>(null);
  const [indiceDoPrimeiroNovo, setIndiceDoPrimeiroNovo] = useState<number>();
  const focoPendente = useRef(false);

  useEffect(() => {
    if (!focoPendente.current || indiceDoPrimeiroNovo === undefined) return;
    if (consulta.isFetchNextPageError) {
      focoPendente.current = false;
      return;
    }
    if (itens.length <= indiceDoPrimeiroNovo) return;

    focoPendente.current = false;
    primeiroNovo.current?.focus();
  }, [itens.length, indiceDoPrimeiroNovo, consulta.isFetchNextPageError]);

  if (isPending) return <Carregando rotulo={rotuloCarregando} />;

  const tentarNovamente = () => void consulta.refetch();
  const falhaDaLista = error !== null && !consulta.isFetchNextPageError ? error : null;

  if (falhaDaLista !== null && data === undefined) {
    return <Falha erro={falhaDaLista} aoTentarNovamente={tentarNovamente} />;
  }

  const carregarMais = () => {
    if (isFetchingNextPage) return;
    setIndiceDoPrimeiroNovo(itens.length);
    focoPendente.current = true;
    void consulta.fetchNextPage();
  };

  return (
    <div className="lista-paginada" aria-busy={isPlaceholderData}>
      <FalhaAoAtualizar erro={falhaDaLista} aoTentarNovamente={tentarNovamente} />

      <div className="lista-paginada__resumo">
        <p className="dica" aria-live="polite">
          {isPlaceholderData ? 'Atualizando…' : pluralizar(itens.length, ...substantivo)}
        </p>
        <Medicao medicao={ultima} />
      </div>

      {itens.length === 0 ? (
        vazio
      ) : (
        <ul className={classeDaLista}>
          {itens.map((item, indice) => {
            const alvo = indice === indiceDoPrimeiroNovo;

            return (
              <li
                key={item.id}
                className={classeDoItem}
                ref={alvo ? primeiroNovo : undefined}
                tabIndex={alvo ? -1 : undefined}
              >
                {children(item)}
              </li>
            );
          })}
        </ul>
      )}

      {consulta.isFetchNextPageError && error !== null && (
        <Falha erro={error} titulo="Não foi possível carregar a próxima página" />
      )}

      {hasNextPage && (
        <div className="lista-paginada__mais">
          <button
            type="button"
            className="botao"
            onClick={carregarMais}
            aria-disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
          </button>
        </div>
      )}
    </div>
  );
}
