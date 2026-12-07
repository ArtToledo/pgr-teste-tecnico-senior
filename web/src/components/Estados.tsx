import type { ReactNode } from 'react';
import { ErroApi } from '../api/cliente';

export function Carregando({ rotulo, linhas = 3 }: { rotulo: string; linhas?: number }) {
  return (
    <div className="carregando" role="status" aria-live="polite">
      <span className="visually-hidden">{rotulo}</span>
      {Array.from({ length: linhas }, (_, indice) => (
        <div className="esqueleto" key={indice} aria-hidden="true" />
      ))}
    </div>
  );
}

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="vazio" role="status">
      <p className="vazio__titulo">{titulo}</p>
      {children !== undefined && <p className="vazio__texto">{children}</p>}
    </div>
  );
}

interface PropsFalha {
  erro: Error;
  titulo?: string;
  aoTentarNovamente?: () => void;
  children?: ReactNode;
}

export function FalhaAoAtualizar({
  erro,
  aoTentarNovamente,
}: {
  erro: Error | null;
  aoTentarNovamente: () => void;
}) {
  if (erro === null) return null;

  return (
    <Falha
      erro={erro}
      titulo="Não foi possível atualizar. Os dados abaixo são da última consulta que deu certo."
      aoTentarNovamente={aoTentarNovamente}
    />
  );
}

export function Falha({ erro, titulo, aoTentarNovamente, children }: PropsFalha) {
  const status = erro instanceof ErroApi && erro.status > 0 ? erro.status : undefined;
  const repetivel = !(erro instanceof ErroApi && erro.doCliente);

  return (
    <div className="falha" role="alert">
      <p className="falha__titulo">{titulo ?? 'A consulta falhou'}</p>
      <p className="falha__mensagem">
        {erro.message}
        {status !== undefined && <span className="falha__status"> · HTTP {status}</span>}
      </p>
      <div className="falha__acoes">
        {repetivel && aoTentarNovamente !== undefined && (
          <button type="button" className="botao" onClick={aoTentarNovamente}>
            Tentar novamente
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
