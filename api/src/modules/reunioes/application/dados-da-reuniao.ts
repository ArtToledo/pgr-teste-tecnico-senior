export interface PlantaDaReuniao {
  readonly nome: string;
  readonly codigo: string;
}

export interface DadosDaReuniao {
  readonly id: bigint;
  readonly plantaId: number | null;
  readonly planta: PlantaDaReuniao | null;
  readonly nivel: string;
  readonly dataReuniao: Date;
  readonly diaSemana: string | null;
  readonly inicio: Date | null;
  readonly fim: Date | null;
  readonly status: string | null;
  readonly campoTimerSegundos: number | null;
  readonly resumoTexto: string | null;
}
