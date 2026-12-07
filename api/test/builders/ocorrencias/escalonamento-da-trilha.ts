import { type EloDaCadeia, type EscalonamentoDaTrilha } from '@/modules/ocorrencias/application';
import { instante } from '../massa-de-teste';

export function umEscalonamentoDaTrilha(
  dados: Partial<EscalonamentoDaTrilha> = {},
): EscalonamentoDaTrilha {
  return {
    id: 1n,
    piapId: 30n,
    nivelOrigem: 'N1',
    nivelDestino: 'N2',
    campoEscalonadoId: null,
    motivo: 'Precisa de decisao do nivel superior',
    criadoEm: instante('2026-03-10 09:00:00'),
    piap: { problema: 'Parada na envasadora', status: 'ABERTO', plantaId: 2 },
    ...dados,
  };
}

export function umElo(dados: Partial<EloDaCadeia> & Pick<EloDaCadeia, 'id'>): EloDaCadeia {
  return { nivelOrigem: 'N1', nivelDestino: 'N2', campoEscalonadoId: null, ...dados };
}
