import type { ReactNode } from 'react';
import { ErroApi } from '../api/cliente';
import { Simbolo } from './Marca';
import { Glifo } from './Sinal';

export type FormaDoEsqueleto = 'livro' | 'ata' | 'painel' | 'registros';

const PECAS: Readonly<Record<FormaDoEsqueleto, readonly string[]>> = {
  livro: ['linha', 'linha', 'linha', 'linha', 'linha', 'linha'],
  ata: ['ficha', 'faixa', 'bloco', 'tabela'],
  painel: ['andon', 'mostradores', 'tabela'],
  registros: ['registro', 'registro', 'registro'],
};

export function Carregando({ rotulo, forma }: { rotulo: string; forma: FormaDoEsqueleto }) {
  return (
    <div className="carregando" data-forma={forma} role="status" aria-live="polite">
      <span className="visually-hidden">{rotulo}</span>
      {PECAS[forma].map((peca, indice) => (
        <div className={`esqueleto esqueleto--${peca}`} key={indice} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="vazio" role="status">
      <Simbolo acesos={0} />
      <div>
        <p className="vazio__titulo">{titulo}</p>
        {children !== undefined && <p className="vazio__texto">{children}</p>}
      </div>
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
      desatualizado
    />
  );
}

export function Falha({
  erro,
  titulo,
  aoTentarNovamente,
  children,
  desatualizado = false,
}: PropsFalha & { desatualizado?: boolean }) {
  const status = erro instanceof ErroApi && erro.status > 0 ? erro.status : undefined;
  const repetivel = !(erro instanceof ErroApi && erro.doCliente);

  return (
    <div className="falha" role="alert" data-desatualizado={desatualizado}>
      <Glifo glifo={desatualizado ? 'triangulo' : 'losango'} />
      <div className="falha__corpo">
        <p className="falha__titulo">{titulo ?? 'A consulta falhou'}</p>
        <p className="falha__mensagem">
          {erro.message}
          {status !== undefined && <span className="falha__status dado"> · HTTP {status}</span>}
        </p>
      </div>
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
