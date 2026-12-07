import type { EscalonamentoDoPiap } from '../api/contrato';
import { NIVEIS } from '../lib/opcoes-de-filtro';
import { formatarDataHora } from '../lib/formatar';

export function CadeiaDeEscalonamento({ passos }: { passos: readonly EscalonamentoDoPiap[] }) {
  if (passos.length === 0) {
    return <p className="dica">Sem escalonamentos: tratado no nível de origem.</p>;
  }

  return (
    <ol className="cadeia" aria-label="Cadeia de escalonamento">
      {passos.map((passo) => (
        <li key={passo.id} className="cadeia__passo">
          <span className="cadeia__salto">
            <span className="nivel" data-nivel={passo.nivel_origem}>
              {passo.nivel_origem}
            </span>
            <span aria-hidden="true">→</span>
            <span className="visually-hidden">para</span>
            <span className="nivel" data-nivel={passo.nivel_destino}>
              {passo.nivel_destino}
            </span>
          </span>
          <span className="cadeia__motivo">{passo.motivo}</span>
          {passo.criado_em !== undefined && passo.criado_em !== '' && (
            <span className="cadeia__quando tnum">{formatarDataHora(passo.criado_em)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

export function TrilhaDeNiveis({ origem, destino }: { origem: string; destino: string }) {
  const indiceOrigem = NIVEIS.findIndex((nivel) => nivel === origem);
  const indiceDestino = NIVEIS.findIndex((nivel) => nivel === destino);
  const inicio = Math.min(indiceOrigem, indiceDestino);
  const fim = Math.max(indiceOrigem, indiceDestino);

  return (
    <div className="trilha" aria-hidden="true">
      {NIVEIS.map((nivel, indice) => {
        const papel =
          indice === indiceOrigem ? 'origem' : indice === indiceDestino ? 'destino' : undefined;
        const percorrido = inicio >= 0 && indice >= inicio && indice <= fim;

        return (
          <span
            key={nivel}
            className="trilha__nivel"
            data-papel={papel}
            data-percorrido={percorrido}
          >
            {nivel}
          </span>
        );
      })}
    </div>
  );
}
