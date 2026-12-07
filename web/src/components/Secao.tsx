import type { ReactNode } from 'react';
import { formatarNumero } from '../lib/formatar';

export function Secao({
  numero,
  titulo,
  contagem,
  nota,
  children,
}: {
  numero?: number;
  titulo: string;
  contagem?: number;
  nota?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className="secao" aria-label={titulo}>
      <header className="secao__cabeca">
        <h2 className="secao__titulo">
          {numero !== undefined && (
            <span className="secao__numero dado" aria-hidden="true">
              {String(numero).padStart(2, '0')}
            </span>
          )}
          {titulo}
          {contagem !== undefined && (
            <span className="secao__contagem dado">{formatarNumero(contagem)}</span>
          )}
        </h2>
        {nota !== undefined && <p className="secao__nota">{nota}</p>}
      </header>
      {children}
    </section>
  );
}
