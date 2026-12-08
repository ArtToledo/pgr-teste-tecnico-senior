import type { PilarCronometrado } from '../api/contrato';
import { formatarCronometro, formatarNumero } from '../lib/formatar';
import { useEffect, useRef, useState, type RefObject } from 'react';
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

const LARGURA_DA_LETRA = 9.5;
const LARGURA_DO_ALGARISMO = 8;
const RESPIRO = 16;
const RESPIRO_DO_NUMERO = 12;

export function sigla(descricao: string): string {
  const palavras = descricao
    .trim()
    .split(/\s+/)
    .filter((palavra) => palavra.length > 2);
  if (palavras.length > 1)
    return palavras
      .map((palavra) => palavra.charAt(0))
      .join('')
      .toUpperCase();

  return descricao.trim().slice(0, 3).toUpperCase();
}

export function rotuloQueCabe(
  descricao: string,
  ordem: number,
  larguraPx: number | undefined,
): RotuloDoSegmento {
  const numero = String(ordem);
  const cabeNumero = (largura: number) =>
    largura >= numero.length * LARGURA_DO_ALGARISMO + RESPIRO_DO_NUMERO;
  const cabeTexto = (texto: string, largura: number) =>
    largura >= texto.length * LARGURA_DA_LETRA + RESPIRO;

  if (larguraPx === undefined) return { tipo: 'numero', texto: numero };
  if (cabeTexto(descricao, larguraPx)) return { tipo: 'nome', texto: descricao };

  const abreviado = sigla(descricao);
  if (cabeTexto(abreviado, larguraPx)) return { tipo: 'sigla', texto: abreviado };
  if (cabeNumero(larguraPx)) return { tipo: 'numero', texto: numero };

  return { tipo: 'nenhum', texto: '' };
}

function useLarguraMedida<E extends Element>(): [RefObject<E>, number | undefined] {
  const alvo = useRef<E>(null);
  const [largura, setLargura] = useState<number>();

  useEffect(() => {
    const elemento = alvo.current;
    if (elemento === null || typeof ResizeObserver === 'undefined') return;

    const observador = new ResizeObserver(([entrada]) => {
      if (entrada !== undefined) setLargura(entrada.contentRect.width);
    });
    observador.observe(elemento);

    return () => observador.disconnect();
  }, []);

  return [alvo, largura];
}

export function FaixaDePilares({
  pilares,
  maisDemorado,
}: {
  pilares: PilarCronometrado[];
  maisDemorado: string;
}) {
  const [barra, larguraDaBarra] = useLarguraMedida<SVGSVGElement>();

  if (pilares.length === 0) return <Vazio titulo="Nenhum pilar cronometrado." />;

  const segmentos = segmentosDaFaixa(pilares, maisDemorado);

  return (
    <div className="faixa">
      <svg className="faixa__barra" height="56" ref={barra} focusable="false" aria-hidden="true">
        {segmentos.map(({ pilar, inicio, largura, maisDemorado: destaque }) => {
          const rotulo = rotuloQueCabe(
            pilar.descricao,
            pilar.ordem,
            larguraDaBarra === undefined ? undefined : (largura / 100) * larguraDaBarra,
          );
          const tempo = formatarCronometro(pilar.timer_segundos);

          return (
            <g key={pilar.pilar_id} data-destaque={destaque} className="faixa__segmento">
              <title>
                {`${String(pilar.ordem)} · ${pilar.descricao} · ${tempo}${destaque ? ' · mais demorado' : ''}`}
              </title>
              <rect x={`${inicio}%`} y="0" width={`${largura}%`} height="56" />
              {rotulo.tipo !== 'nenhum' && (
                <text x={`${inicio}%`} dx="8" y="20" className="faixa__ordem">
                  {pilar.ordem}
                </text>
              )}
              {(rotulo.tipo === 'nome' || rotulo.tipo === 'sigla') && (
                <text
                  x={`${inicio}%`}
                  dx="8"
                  y="44"
                  className="faixa__rotulo"
                  data-tipo={rotulo.tipo}
                >
                  {rotulo.texto}
                </text>
              )}
            </g>
          );
        })}
      </svg>{' '}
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
