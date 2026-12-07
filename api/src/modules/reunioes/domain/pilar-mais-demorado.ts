export interface TempoDoPilar {
  readonly descricao: string;
  readonly timerSegundos: number;
}

export function pilarMaisDemorado(_pilares: readonly TempoDoPilar[]): string {
  throw new Error('pilarMaisDemorado ainda nao implementado');
}
