import type { PilarCronometrado } from '../api/contrato';

export function pilaresEmOrdem(pilares: readonly PilarCronometrado[]): PilarCronometrado[] {
  return [...pilares].sort((a, b) => a.ordem - b.ordem || a.pilar_id - b.pilar_id);
}
