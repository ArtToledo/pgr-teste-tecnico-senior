import { useMemo, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { enderecoDe, estadoDe, lerRota, type Rota } from './rotas';

const EVENTO = 'cr:navegacao';

function inscrever(aoMudar: () => void): () => void {
  window.addEventListener('popstate', aoMudar);
  window.addEventListener(EVENTO, aoMudar);

  return () => {
    window.removeEventListener('popstate', aoMudar);
    window.removeEventListener(EVENTO, aoMudar);
  };
}

const SEPARADOR = '\n';

function enderecoAtual(): string {
  return window.location.pathname + window.location.search;
}

function juntar(endereco: string, estado: unknown): string {
  return `${endereco}${SEPARADOR}${JSON.stringify(estado ?? null)}`;
}

function instantaneo(): string {
  return juntar(enderecoAtual(), window.history.state);
}

export function navegar(rota: Rota, { substituir = false } = {}): void {
  const destino = enderecoDe(rota);
  const estado = estadoDe(rota);
  if (juntar(destino, estado) === instantaneo()) return;

  if (substituir) {
    window.history.replaceState(estado, '', destino);
  } else {
    window.history.pushState(estado, '', destino);
    window.scrollTo({ top: 0 });
  }

  window.dispatchEvent(new Event(EVENTO));
}

export function useRota(): Rota {
  const atual = useSyncExternalStore(inscrever, instantaneo);

  return useMemo(() => {
    const quebra = atual.indexOf(SEPARADOR);
    const url = new URL(atual.slice(0, quebra), window.location.origin);

    return lerRota(url.pathname, url.search, JSON.parse(atual.slice(quebra + 1)) as unknown);
  }, [atual]);
}

type PropsElo = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { para: Rota };

export function Elo({ para, onClick, ...resto }: PropsElo) {
  const aoClicar = (evento: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(evento);
    const comModificador = evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey;
    if (evento.defaultPrevented || evento.button !== 0 || comModificador) return;

    evento.preventDefault();
    navegar(para);
  };

  return <a {...resto} href={enderecoDe(para)} onClick={aoClicar} />;
}
