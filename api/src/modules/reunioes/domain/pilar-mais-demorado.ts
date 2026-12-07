export interface TempoDoPilar {
  readonly descricao: string;
  readonly timerSegundos: number;
}

export function pilarMaisDemorado(pilares: readonly TempoDoPilar[]): string {
  const maisDemorado = pilares.reduce<TempoDoPilar | null>(
    (lider, pilar) => (lider === null || pilar.timerSegundos > lider.timerSegundos ? pilar : lider),
    null,
  );

  return maisDemorado?.descricao ?? '';
}
