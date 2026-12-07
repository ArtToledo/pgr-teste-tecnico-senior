import type { Comentario } from '../api/contrato';
import { formatarDataHora, textoOuVazio } from '../lib/formatar';
import { Verificacao } from './Sinal';

interface MarcadoresDoPiap {
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
}

export function MarcadoresPiap({ piap }: { piap: MarcadoresDoPiap }) {
  return (
    <ul className="verificacoes" aria-label="Marcadores do método">
      <li>
        <Verificacao marcado={piap.top3}>Top 3</Verificacao>
      </li>
      <li>
        <Verificacao marcado={piap.go_and_see}>Go &amp; See</Verificacao>
      </li>
      <li>
        <Verificacao marcado={piap.suporte_solicitado}>Suporte</Verificacao>
      </li>
    </ul>
  );
}

interface ConteudoDoPiap {
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
}

export function QuadroPiap({ piap }: { piap: ConteudoDoPiap }) {
  return (
    <dl className="quadro-piap">
      <div className="quadro-piap__coluna">
        <dt>
          <span className="quadro-piap__letra" aria-hidden="true">
            P
          </span>
          Problema
        </dt>
        <dd>{textoOuVazio(piap.problema)}</dd>
      </div>
      <div className="quadro-piap__coluna">
        <dt>
          <span className="quadro-piap__letra" aria-hidden="true">
            I
          </span>
          Impacto
        </dt>
        <dd>{textoOuVazio(piap.impacto)}</dd>
      </div>
      <div className="quadro-piap__coluna">
        <dt>
          <span className="quadro-piap__letra" aria-hidden="true">
            A
          </span>
          Ação imediata
        </dt>
        <dd>{textoOuVazio(piap.acao_imediata)}</dd>
      </div>
    </dl>
  );
}

export function Comentarios({ comentarios, vazio }: { comentarios: Comentario[]; vazio: string }) {
  if (comentarios.length === 0) return <p className="dica">{vazio}</p>;

  return (
    <ul className="comentarios">
      {comentarios.map((comentario) => (
        <li key={comentario.id} className="comentario">
          <p className="comentario__cabeca">
            <span className="comentario__quando dado">
              {formatarDataHora(comentario.criado_em)}
            </span>
            <strong className="comentario__autor">{comentario.autor}</strong>
          </p>
          <p className="comentario__texto">{textoOuVazio(comentario.texto)}</p>
        </li>
      ))}
    </ul>
  );
}
