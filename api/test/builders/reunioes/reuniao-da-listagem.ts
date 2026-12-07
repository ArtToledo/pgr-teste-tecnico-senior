import { type DadosDaReuniao, type ReuniaoDaListagem } from '@/modules/reunioes/application';

export function dadosDaReuniao(sobrescrever: Partial<DadosDaReuniao> = {}): DadosDaReuniao {
  return {
    id: 1n,
    plantaId: 1,
    planta: { nome: 'Planta Alfa', codigo: 'ALF' },
    nivel: 'N1',
    dataReuniao: new Date('2026-03-10T00:00:00.000Z'),
    diaSemana: 'terça-feira',
    inicio: new Date('2026-03-10T07:00:00.000Z'),
    fim: new Date('2026-03-10T07:45:00.000Z'),
    status: 'CONCLUIDA',
    campoTimerSegundos: 600,
    resumoTexto: 'Síntese da reunião.',
    ...sobrescrever,
  };
}

export function reuniaoDaListagem(
  sobrescrever: Partial<ReuniaoDaListagem> = {},
): ReuniaoDaListagem {
  return {
    ...dadosDaReuniao(sobrescrever),
    presencas: [],
    piaps: [],
    planos: [],
    ...sobrescrever,
  };
}

export function reunioesDaListagem(quantidade: number): ReuniaoDaListagem[] {
  return Array.from({ length: quantidade }, (_, indice) =>
    reuniaoDaListagem({ id: BigInt(indice + 1) }),
  );
}
