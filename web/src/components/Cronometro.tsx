import { formatarCronometro, formatarDuracao } from '../lib/formatar';
import type { Rotulo } from '../lib/rotulos';
import { Sinal } from './Sinal';

export const ESCALA_DA_REGUA_SEGUNDOS = 3600;
const MARCAS = [0.25, 0.5, 0.75];

export function fracaoDaRegua(segundos: number): number {
  return Math.min(1, Math.max(0, segundos / ESCALA_DA_REGUA_SEGUNDOS));
}

export function ReguaDeTempo({ segundos, tom }: { segundos: number; tom: Rotulo['tom'] }) {
  const fracao = fracaoDaRegua(segundos);
  const passou = segundos > ESCALA_DA_REGUA_SEGUNDOS;
  const largura = `${(fracao * 100).toFixed(2)}%`;

  return (
    <svg
      className="regua"
      data-tom={tom}
      data-passou={passou}
      aria-hidden="true"
      focusable="false"
      height="12"
    >
      <rect className="regua__trilha" x="0" y="4" width="100%" height="4" />
      <rect
        className="regua__tempo"
        x="0"
        y="3"
        width={largura}
        height="6"
        data-largura={largura}
      />
      {MARCAS.map((marca) => (
        <rect
          key={marca}
          className="regua__marca"
          x={`${marca * 100}%`}
          y="0"
          width="1"
          height="12"
        />
      ))}
      {passou && (
        <svg x="100%" y="0" overflow="visible" className="regua__estouro">
          <path d="M-7 0 0 6-7 12Z" />
        </svg>
      )}
    </svg>
  );
}

export function Cronometro({ segundos, estado }: { segundos: number; estado: Rotulo }) {
  return (
    <div className="cronometro" data-tom={estado.tom}>
      <p className="cronometro__leitura">
        <span className="cronometro__valor dado" title={formatarDuracao(segundos)}>
          {formatarCronometro(segundos)}
        </span>
        <Sinal rotulo={estado} contexto="Tempo" />
      </p>
      <ReguaDeTempo segundos={segundos} tom={estado.tom} />
    </div>
  );
}
