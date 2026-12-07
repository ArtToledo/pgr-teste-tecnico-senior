import { useMemo, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { enderecoDe, lerRota, type Rota } from './rotas';

const EVENTO = 'cr:navegacao';

function inscrever(aoMudar: () => void): () => void {
  window.addEventListener('popstate', aoMudar);
  window.addEventListener(EVENTO, aoMudar);

  return () => {
    window.removeEventListener('popstate', aoMudar);
    window.removeEventListener(EVENTO, aoMudar);
  };
}

function enderecoAtual(): string {
  return window.location.pathname + window.location.search;
}

export function navegar(rota: Rota, { substituir = false } = {}): void {
  const destino = enderecoDe(rota);
  if (destino === enderecoAtual()) return;

  if (substituir) {
    window.history.replaceState(null, '', destino);
  } else {
    window.history.pushState(null, '', destino);
    window.scrollTo({ top: 0 });
  }

  window.dispatchEvent(new Event(EVENTO));
}

export function useRota(): Rota {
  const endereco = useSyncExternalStore(inscrever, enderecoAtual);

  return useMemo(() => {
    const url = new URL(endereco, window.location.origin);

    return lerRota(url.pathname, url.search);
  }, [endereco]);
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
