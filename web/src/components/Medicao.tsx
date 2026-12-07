import type { Medicao as MedicaoDaApi } from '../api/contrato';
import { formatarMedicao } from '../lib/formatar';

export function Medicao({ medicao }: { medicao: MedicaoDaApi | undefined }) {
  return (
    <p
      className="instrumento"
      title="Tempo de resposta e comandos SQL que a API mediu para esta consulta"
      data-vazio={medicao === undefined}
    >
      <span className="instrumento__rotulo">Consulta</span>
      <span className="instrumento__valor dado">
        {medicao === undefined
          ? '— ms · — SQL'
          : formatarMedicao(medicao.tempo_ms, medicao.consultas_sql)}
      </span>
    </p>
  );
}
