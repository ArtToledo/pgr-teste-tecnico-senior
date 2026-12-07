import type { ReactNode } from 'react';
import type { Medicao as MedicaoDaApi } from '../api/contrato';
import { Medicao } from './Medicao';

interface Props {
  sobretitulo: ReactNode;
  titulo: ReactNode;
  pergunta?: ReactNode;
  medicao: MedicaoDaApi | undefined;
  children?: ReactNode;
}

export function CabecaDaTela({ sobretitulo, titulo, pergunta, medicao, children }: Props) {
  return (
    <header className="cabeca">
      <div className="cabeca__linha">
        <div className="cabeca__titulos">
          <p className="cabeca__sobre rotulo">{sobretitulo}</p>
          <h1 className="cabeca__titulo">{titulo}</h1>
        </div>
        <Medicao medicao={medicao} />
      </div>
      {pergunta !== undefined && <p className="cabeca__pergunta">{pergunta}</p>}
      {children}
    </header>
  );
}
