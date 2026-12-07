export type NomeDoTurno = 'MANHA' | 'TARDE' | 'NOITE';

export class Turno {
  static readonly MANHA = new Turno('MANHA', 0, 0);
  static readonly TARDE = new Turno('TARDE', 0, 0);
  static readonly NOITE = new Turno('NOITE', 0, 0);

  private constructor(
    readonly nome: NomeDoTurno,
    readonly horaInicial: number,
    readonly horaFinal: number,
  ) {}

  static de(_texto: string | null | undefined): Turno | null {
    throw new Error('Turno ainda nao implementado');
  }

  get atravessaMeiaNoite(): boolean {
    throw new Error('Turno ainda nao implementado');
  }

  contemHora(_hora: number): boolean {
    throw new Error('Turno ainda nao implementado');
  }
}
