import type { Rotulo } from '../lib/rotulos';

interface Props {
  rotulo: Rotulo;
  contexto?: string;
}

export function Selo({ rotulo, contexto }: Props) {
  return (
    <span className={`selo selo--${rotulo.tom}`}>
      <span className="selo__marca" aria-hidden="true" />
      {contexto !== undefined && <span className="visually-hidden">{contexto}: </span>}
      {rotulo.texto}
    </span>
  );
}

export function Nivel({ nivel }: { nivel: string }) {
  return (
    <span className="nivel" data-nivel={nivel}>
      {nivel}
    </span>
  );
}

export function Marcador({ children }: { children: string }) {
  return <span className="marcador">{children}</span>;
}
