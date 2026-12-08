import { useId } from 'react';
import type { EscalonamentoDoPiap } from '../api/contrato';
import { formatarDataHora } from '../lib/formatar';
import { NIVEIS } from '../lib/opcoes-de-filtro';
import { posicaoDoNivel, SimboloCompacto } from './Marca';

export function CadeiaDeEscalonamento({ passos }: { passos: readonly EscalonamentoDoPiap[] }) {
  if (passos.length === 0) {
    return <p className="dica">Sem escalonamentos: tratado no nível de origem.</p>;
  }

  return (
    <ol className="cadeia" aria-label="Cadeia de escalonamento">
      {passos.map((passo) => (
        <li key={passo.id} className="cadeia__passo">
          <span className="cadeia__salto">
            <SimboloCompacto acesos={posicaoDoNivel(passo.nivel_destino)} />
            <span className="dado">
              {passo.nivel_origem}
              <span aria-hidden="true"> → </span>
              <span className="visually-hidden"> para </span>
              {passo.nivel_destino}
            </span>
          </span>
          <span className="cadeia__motivo">{passo.motivo}</span>
          {passo.criado_em !== undefined && passo.criado_em !== '' && (
            <span className="cadeia__quando dado">{formatarDataHora(passo.criado_em)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

const LARGURA_DA_BARRA = 18;
const PASSO = 26;
const BASE = 58;
const MARGEM = 4;

function geometria(indice: number) {
  const x = MARGEM + indice * PASSO;
  const topo = (deslocamento: number) =>
    46 - ((x + deslocamento - MARGEM) * 36) / (4 * PASSO + LARGURA_DA_BARRA);
  return {
    x,
    esquerda: topo(0),
    direita: topo(LARGURA_DA_BARRA),
    centro: x + LARGURA_DA_BARRA / 2,
  };
}

export type PapelNaEscada = 'origem' | 'destino' | 'origem-destino' | 'percorrido' | 'fora';

export function papelNaEscada(indice: number, origem: number, destino: number): PapelNaEscada {
  if (indice === origem && indice === destino) return 'origem-destino';
  if (indice === origem) return 'origem';
  if (indice === destino) return 'destino';
  const inicio = Math.min(origem, destino);
  const fim = Math.max(origem, destino);
  return origem >= 0 && destino >= 0 && indice > inicio && indice < fim ? 'percorrido' : 'fora';
}

export function EscadaDeNiveis({ origem, destino }: { origem: string; destino: string }) {
  const ponta = `escada-ponta-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const indiceOrigem = posicaoDoNivel(origem) - 1;
  const indiceDestino = posicaoDoNivel(destino) - 1;
  const conhecidos = indiceOrigem >= 0 && indiceDestino >= 0;
  const de = geometria(indiceOrigem);
  const para = geometria(indiceDestino);
  const alturaDoArco = Math.min(de.esquerda, para.direita) - 8;
  const arco =
    indiceOrigem === indiceDestino
      ? `M${de.centro - 5} ${de.esquerda - 3}C${de.centro - 8} ${de.esquerda - 16} ${de.centro + 8} ${de.esquerda - 16} ${de.centro + 5} ${de.esquerda - 4}`
      : `M${de.centro} ${de.esquerda - 3}C${de.centro} ${alturaDoArco} ${para.centro} ${alturaDoArco} ${para.centro} ${para.esquerda - 5}`;

  return (
    <svg
      className="escada"
      viewBox="0 0 132 76"
      width="132"
      height="76"
      role="img"
      aria-label={`Escada de níveis: de ${origem} para ${destino}`}
    >
      {NIVEIS.map((nivel, indice) => {
        const { x, esquerda, direita } = geometria(indice);
        return (
          <g key={nivel} data-papel={papelNaEscada(indice, indiceOrigem, indiceDestino)}>
            <path
              className="escada__degrau"
              d={`M${x} ${BASE}V${esquerda}L${x + LARGURA_DA_BARRA} ${direita}V${BASE}Z`}
            />
            <text className="escada__nivel" x={x + LARGURA_DA_BARRA / 2} y={72} textAnchor="middle">
              {nivel}
            </text>
          </g>
        );
      })}
      {conhecidos && <path className="escada__arco" d={arco} markerEnd={`url(#${ponta})`} />}
      <defs>
        <marker
          id={ponta}
          viewBox="0 0 8 8"
          refX="4"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path className="escada__ponta" d="M0 0 8 4 0 8Z" />
        </marker>
      </defs>
    </svg>
  );
}
