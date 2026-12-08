import type { ReactNode } from 'react';
import type { Glifo as TipoDeGlifo, Rotulo } from '../lib/rotulos';

const DESENHOS: Readonly<Record<TipoDeGlifo, ReactNode>> = {
  circulo: <circle cx="6" cy="6" r="4.5" />,
  triangulo: <path d="M6 1.2 11.2 10.6H.8Z" />,
  losango: <path d="M6 .6 11.4 6 6 11.4.6 6Z" />,
  traco: <path d="M1.5 4.75h9v2.5h-9Z" />,
  visto: <path d="M1.4 6.4 4.6 9.6 10.8 2.6" className="glifo__linha" />,
  andamento: (
    <>
      <circle cx="6" cy="6" r="4.25" className="glifo__linha" />
      <path d="M6 1.75a4.25 4.25 0 0 1 0 8.5Z" />
    </>
  ),
  agenda: <circle cx="6" cy="6" r="4.25" className="glifo__linha" />,
  cancelado: <path d="M2 2 10 10M10 2 2 10" className="glifo__linha" />,
  sobe: <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" className="glifo__linha" />,
  desce: <path d="M2.5 2.5 9.5 9.5M9.5 4v5.5H4" className="glifo__linha" />,
  segue: <path d="M1 6h9.5M7 2.5 10.5 6 7 9.5" className="glifo__linha" />,
};

export function Glifo({ glifo }: { glifo: TipoDeGlifo }) {
  return (
    <svg className="glifo" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      {DESENHOS[glifo]}
    </svg>
  );
}

interface Props {
  rotulo: Rotulo;
  contexto?: string;
}

export function Sinal({ rotulo, contexto }: Props) {
  return (
    <span className="sinal" data-tom={rotulo.tom} data-glifo={rotulo.glifo}>
      <Glifo glifo={rotulo.glifo} />
      {contexto !== undefined && <span className="visually-hidden">{contexto}: </span>}
      {rotulo.texto}
    </span>
  );
}

export function SinalDeDesvio({
  rotulo,
  contexto,
  semTraco = false,
}: Props & { semTraco?: boolean }) {
  if (!rotulo.esperado) return <Sinal rotulo={rotulo} contexto={contexto} />;

  return (
    <span className="sinal sinal--esperado" data-tom={rotulo.tom} data-esperado="true">
      {!semTraco && <span className="sinal__traco" aria-hidden="true" />}
      <span className="visually-hidden">
        {contexto === undefined ? rotulo.texto : `${contexto}: ${rotulo.texto}`}
      </span>
    </span>
  );
}
export function Marcador({ children }: { children: string }) {
  return <span className="marcador">{children}</span>;
}

export function Verificacao({ marcado, children }: { marcado: boolean; children: string }) {
  return (
    <span className="verificacao" data-marcado={marcado}>
      <svg className="verificacao__caixa" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
        <rect x="0.5" y="0.5" width="11" height="11" />
        {marcado && <path d="M2.6 6.2 5 8.6 9.6 3.4" />}
      </svg>
      <span className="visually-hidden">{marcado ? 'Sim: ' : 'Não: '}</span>
      {children}
    </span>
  );
}
