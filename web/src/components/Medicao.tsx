import type { Medicao as MedicaoDaApi } from '../api/contrato';
import { formatarMedicao } from '../lib/formatar';

export function Medicao({ medicao }: { medicao: MedicaoDaApi | undefined }) {
  if (medicao === undefined) return null;

  return (
    <p className="medicao" title="Tempo de resposta e consultas SQL informados pela API">
      <span className="medicao__rotulo">API</span>
      <span className="tnum">{formatarMedicao(medicao.tempo_ms, medicao.consultas_sql)}</span>
    </p>
  );
}
