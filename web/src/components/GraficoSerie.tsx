import { useId, useState, type KeyboardEvent } from 'react';
import { formatarDataCurta, formatarValor } from '../lib/formatar';
import type { PontoSerie } from '../lib/painel';

const LARGURA = 260;
const ALTURA = 140;
const MARGEM = { topo: 24, direita: 8, base: 20, esquerda: 36 };
const AREA_X = LARGURA - MARGEM.esquerda - MARGEM.direita;
const AREA_Y = ALTURA - MARGEM.topo - MARGEM.base;

interface Props {
  titulo: string;
  serie: PontoSerie[];
  unidade: string;
  meta?: number | undefined;
}

export interface Escala {
  minimo: number;
  maximo: number;
}

export function calcularEscala(valores: readonly number[]): Escala {
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const folga = (maximo - minimo) * 0.12 || Math.max(Math.abs(maximo) * 0.1, 1);

  const piso = minimo >= 0 ? 0 : -Infinity;

  return { minimo: Math.max(piso, minimo - folga), maximo: maximo + folga };
}

export function GraficoSerie({ titulo, serie, unidade, meta }: Props) {
  const idDescricao = useId();
  const [ativo, setAtivo] = useState<number | undefined>(undefined);

  if (serie.length === 0) return null;

  const escala = calcularEscala(
    meta === undefined ? serie.map((p) => p.valor) : [...serie.map((p) => p.valor), meta],
  );
  const passo = serie.length > 1 ? AREA_X / (serie.length - 1) : 0;
  const xDe = (indice: number) =>
    MARGEM.esquerda + (serie.length > 1 ? indice * passo : AREA_X / 2);
  const yDe = (valor: number) =>
    MARGEM.topo + AREA_Y - ((valor - escala.minimo) / (escala.maximo - escala.minimo)) * AREA_Y;

  const caminho = serie
    .map(
      (ponto, indice) =>
        `${indice === 0 ? 'M' : 'L'}${xDe(indice).toFixed(1)},${yDe(ponto.valor).toFixed(1)}`,
    )
    .join(' ');

  const marcas = [escala.minimo, (escala.minimo + escala.maximo) / 2, escala.maximo];
  const indiceExibido = ativo ?? serie.length - 1;
  const pontoExibido = serie[indiceExibido];
  const primeiro = serie[0];
  const ultimo = serie.at(-1);

  const aoTeclar = (evento: KeyboardEvent<SVGSVGElement>) => {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    evento.preventDefault();
    const deslocamento = evento.key === 'ArrowLeft' ? -1 : 1;
    setAtivo(Math.min(serie.length - 1, Math.max(0, indiceExibido + deslocamento)));
  };

  const descricao =
    primeiro !== undefined && ultimo !== undefined
      ? `${titulo}: ${serie.length} snapshots, de ${formatarValor(primeiro.valor, unidade)} em ${formatarDataCurta(primeiro.periodo)} a ${formatarValor(ultimo.valor, unidade)} em ${formatarDataCurta(ultimo.periodo)}.`
      : titulo;

  return (
    <figure className="grafico">
      <svg
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        className="grafico__svg"
        role="img"
        aria-labelledby={idDescricao}
        tabIndex={0}
        onKeyDown={aoTeclar}
        onPointerLeave={() => setAtivo(undefined)}
        onBlur={() => setAtivo(undefined)}
      >
        <title id={idDescricao}>{descricao}</title>

        {marcas.map((marca) => (
          <g key={marca} className="grafico__grade">
            <line
              x1={MARGEM.esquerda}
              x2={LARGURA - MARGEM.direita}
              y1={yDe(marca)}
              y2={yDe(marca)}
            />
            <text x={MARGEM.esquerda - 6} y={yDe(marca)} dy="0.32em" textAnchor="end">
              {formatarValor(marca, '', 1)}
            </text>
          </g>
        ))}

        {meta !== undefined && (
          <g className="grafico__meta">
            <line
              x1={MARGEM.esquerda}
              x2={LARGURA - MARGEM.direita}
              y1={yDe(meta)}
              y2={yDe(meta)}
            />
            <text x={MARGEM.esquerda + 4} y={yDe(meta) - 4} textAnchor="start">
              meta {formatarValor(meta, unidade, 1)}
            </text>
          </g>
        )}

        <path d={caminho} className="grafico__linha" />

        {pontoExibido !== undefined && (
          <g className="grafico__foco">
            <line
              x1={xDe(indiceExibido)}
              x2={xDe(indiceExibido)}
              y1={MARGEM.topo}
              y2={MARGEM.topo + AREA_Y}
            />
            <circle cx={xDe(indiceExibido)} cy={yDe(pontoExibido.valor)} r={4.5} />
            <text
              x={Math.min(
                Math.max(xDe(indiceExibido), MARGEM.esquerda + 40),
                LARGURA - MARGEM.direita - 40,
              )}
              y={12}
              textAnchor="middle"
            >
              {formatarDataCurta(pontoExibido.periodo)} ·{' '}
              {formatarValor(pontoExibido.valor, unidade)}
            </text>
          </g>
        )}

        {primeiro !== undefined && ultimo !== undefined && (
          <g className="grafico__eixo">
            <text x={MARGEM.esquerda} y={ALTURA - 4} textAnchor="start">
              {formatarDataCurta(primeiro.periodo)}
            </text>
            {serie.length > 1 && (
              <text x={LARGURA - MARGEM.direita} y={ALTURA - 4} textAnchor="end">
                {formatarDataCurta(ultimo.periodo)}
              </text>
            )}
          </g>
        )}

        {serie.map((ponto, indice) => (
          <rect
            key={`${ponto.periodo}-${indice}`}
            className="grafico__alvo"
            x={xDe(indice) - (passo || AREA_X) / 2}
            y={MARGEM.topo}
            width={passo || AREA_X}
            height={AREA_Y}
            onPointerEnter={() => setAtivo(indice)}
          />
        ))}
      </svg>
    </figure>
  );
}
