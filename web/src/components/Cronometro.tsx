import { formatarCronometro, formatarDuracao } from '../lib/formatar';
import type { Rotulo } from '../lib/rotulos';
import { SinalDeDesvio } from './Sinal';

export function Cronometro({ segundos, estado }: { segundos: number; estado: Rotulo }) {
  return (
    <p className="cronometro" data-tom={estado.tom} data-esperado={estado.esperado}>
      <span className="cronometro__valor dado" title={formatarDuracao(segundos)}>
        {formatarCronometro(segundos)}
      </span>
      <SinalDeDesvio rotulo={estado} contexto="Tempo" semTraco />
    </p>
  );
}
