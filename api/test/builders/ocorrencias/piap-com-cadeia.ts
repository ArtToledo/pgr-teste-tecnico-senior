import {
  type ComentarioDoPiap,
  type EscalonamentoDoPiap,
  type PiapComCadeia,
} from '@/modules/ocorrencias/application';
import { instante } from '../massa-de-teste';

export function umPiap(dados: Partial<PiapComCadeia> = {}): PiapComCadeia {
  return {
    id: 1n,
    plantaId: 1,
    reuniaoId: 10n,
    autor: { id: 7, nome: 'Ana Souza', cargo: 'Supervisora' },
    problema: 'Parada na envasadora',
    impacto: 'Perda de ritmo',
    acaoImediata: 'Ajuste da esteira',
    top3: false,
    goAndSee: false,
    suporteSolicitado: false,
    status: 'ABERTO',
    criadoEm: instante('2026-03-10 08:15:00'),
    escalonamentos: [],
    comentarios: [],
    ...dados,
  };
}

export function umEscalonamentoDoPiap(
  dados: Partial<EscalonamentoDoPiap> = {},
): EscalonamentoDoPiap {
  return {
    id: 100n,
    nivelOrigem: 'N1',
    nivelDestino: 'N2',
    campoEscalonadoId: null,
    motivo: 'Precisa de decisao do nivel superior',
    criadoEm: instante('2026-03-10 09:00:00'),
    ...dados,
  };
}

export function umComentarioDoPiap(dados: Partial<ComentarioDoPiap> = {}): ComentarioDoPiap {
  return {
    id: 500n,
    nomeDoAutor: 'Bruno Lima',
    texto: 'Acompanhando no turno B',
    criadoEm: instante('2026-03-10 12:30:00'),
    ...dados,
  };
}
