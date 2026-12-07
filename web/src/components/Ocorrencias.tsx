import type { Comentario } from '../api/contrato';
import { formatarDataHora, textoOuVazio } from '../lib/formatar';
import { Marcador } from './Selo';

interface MarcadoresDoPiap {
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
}

export function MarcadoresPiap({ piap }: { piap: MarcadoresDoPiap }) {
  return (
    <>
      {piap.top3 && <Marcador>Top 3</Marcador>}
      {piap.go_and_see && <Marcador>Go &amp; See</Marcador>}
      {piap.suporte_solicitado && <Marcador>Suporte solicitado</Marcador>}
    </>
  );
}

export function Comentarios({ comentarios, vazio }: { comentarios: Comentario[]; vazio: string }) {
  if (comentarios.length === 0) return <p className="dica">{vazio}</p>;

  return (
    <ul className="comentarios">
      {comentarios.map((comentario) => (
        <li key={comentario.id} className="comentario">
          <p className="comentario__cabeca">
            <strong>{comentario.autor}</strong>{' '}
            <span className="tnum">{formatarDataHora(comentario.criado_em)}</span>
          </p>
          <p>{textoOuVazio(comentario.texto)}</p>
        </li>
      ))}
    </ul>
  );
}
