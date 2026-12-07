export type NomeDoTurno = 'MANHA' | 'TARDE' | 'NOITE';

export class Turno {
  static readonly MANHA = new Turno('MANHA', 6, 14);
  static readonly TARDE = new Turno('TARDE', 14, 22);
  static readonly NOITE = new Turno('NOITE', 22, 6);

  private static readonly porApelido: ReadonlyMap<string, Turno> = new Map([
    ['A', Turno.MANHA],
    ['MANHA', Turno.MANHA],
    ['B', Turno.TARDE],
    ['TARDE', Turno.TARDE],
    ['C', Turno.NOITE],
    ['NOITE', Turno.NOITE],
  ]);

  private constructor(
    readonly nome: NomeDoTurno,
    readonly horaInicial: number,
    readonly horaFinal: number,
  ) {}

  static de(texto: string | null | undefined): Turno | null {
    return Turno.porApelido.get(texto?.trim().toUpperCase() ?? '') ?? null;
  }

  get atravessaMeiaNoite(): boolean {
    return this.horaInicial > this.horaFinal;
  }

  contemHora(hora: number): boolean {
    return this.atravessaMeiaNoite
      ? hora >= this.horaInicial || hora < this.horaFinal
      : hora >= this.horaInicial && hora < this.horaFinal;
  }
}
