import type { PilarCronometrado } from '../api/contrato';
import { formatarCronometro, formatarNumero } from '../lib/formatar';
import { Vazio } from './Estados';

export interface SegmentoDaFaixa {
  pilar: PilarCronometrado;
  inicio: number;
  largura: number;
  maisDemorado: boolean;
}

export function segmentosDaFaixa(
  pilares: readonly PilarCronometrado[],
  maisDemorado: string,
): SegmentoDaFaixa[] {
  const total = pilares.reduce((soma, pilar) => soma + Math.max(0, pilar.timer_segundos), 0);
  let acumulado = 0;
  return pilares.map((pilar) => {
    const largura = total === 0 ? 0 : (Math.max(0, pilar.timer_segundos) / total) * 100;
    const segmento = {
      pilar,
      inicio: acumulado,
      largura,
      maisDemorado: maisDemorado !== '' && pilar.descricao === maisDemorado,
    };
    acumulado += largura;
    return segmento;
  });
}

export interface RotuloDoSegmento {
  tipo: 'nome' | 'sigla' | 'numero' | 'nenhum';
  texto: string;
}

export function sigla(descricao: string): string {
  throw new Error(`nao implementado: ${descricao}`);
}

export function rotuloQueCabe(
  descricao: string,
  ordem: number,
  larguraPx: number | undefined,
): RotuloDoSegmento {
  throw new Error(`nao implementado: ${descricao} ${String(ordem)} ${String(larguraPx)}`);
}

const LARGURA_MINIMA_DO_NOME = 11;

export function FaixaDePilares({
  pilares,
  maisDemorado,
}: {
  pilares: PilarCronometrado[];
  maisDemorado: string;
}) {
  if (pilares.length === 0) return <Vazio titulo="Nenhum pilar cronometrado." />;

  const segmentos = segmentosDaFaixa(pilares, maisDemorado);

  return (
    <div className="faixa">
      <svg className="faixa__barra" height="56" aria-hidden="true" focusable="false">
        {segmentos.map(({ pilar, inicio, largura, maisDemorado: destaque }) => (
          <g key={pilar.pilar_id} data-destaque={destaque} className="faixa__segmento">
            <rect x={`${inicio}%`} y="0" width={`${largura}%`} height="56" />
            <text x={`${inicio}%`} dx="8" y="20" className="faixa__ordem">
              {pilar.ordem}
            </text>
            {largura >= LARGURA_MINIMA_DO_NOME && (
              <text x={`${inicio}%`} dx="8" y="44" className="faixa__rotulo">
                {pilar.descricao}
              </text>
            )}
          </g>
        ))}
      </svg>
      <ol className="faixa__legenda" aria-label="Pilares cronometrados">
        {segmentos.map(({ pilar, largura, maisDemorado: destaque }) => (
          <li key={pilar.pilar_id} className="faixa__item" data-destaque={destaque}>
            <span className="faixa__numero dado">{pilar.ordem}</span>
            <span className="faixa__nome">{pilar.descricao}</span>
            <span className="faixa__tempo dado">{formatarCronometro(pilar.timer_segundos)}</span>
            <span className="faixa__parte dado">{formatarNumero(largura, 0)}%</span>
            {destaque && <span className="faixa__marca">Mais demorado</span>}
            {pilar.observacao !== '' && <span className="faixa__obs">{pilar.observacao}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
