export const COMENTARIOS_RECENTES_POR_PIAP = 5;

export interface FiltroDePiaps {
  readonly status?: string;
  readonly top3?: boolean;
  readonly cursor: number | null;
  readonly quantidade: number;
}

export interface AutorDoPiap {
  readonly id: number;
  readonly nome: string;
  readonly cargo: string | null;
}

export interface EscalonamentoDoPiap {
  readonly id: bigint;
  readonly nivelOrigem: string | null;
  readonly nivelDestino: string | null;
  readonly campoEscalonadoId: bigint | null;
  readonly motivo: string | null;
  readonly criadoEm: Date | null;
}

export interface ComentarioDoPiap {
  readonly id: bigint;
  readonly nomeDoAutor: string | null;
  readonly texto: string | null;
  readonly criadoEm: Date | null;
}

export interface PiapComCadeia {
  readonly id: bigint;
  readonly plantaId: number | null;
  readonly reuniaoId: bigint | null;
  readonly autor: AutorDoPiap | null;
  readonly problema: string | null;
  readonly impacto: string | null;
  readonly acaoImediata: string | null;
  readonly top3: boolean | null;
  readonly goAndSee: boolean | null;
  readonly suporteSolicitado: boolean | null;
  readonly status: string | null;
  readonly criadoEm: Date | null;
  readonly escalonamentos: readonly EscalonamentoDoPiap[];
  readonly comentarios: readonly ComentarioDoPiap[];
}

export interface ConsultaDePiapsPort {
  listar(filtro: FiltroDePiaps): Promise<readonly PiapComCadeia[]>;
}

export const CONSULTA_DE_PIAPS = Symbol('ConsultaDePiaps');
