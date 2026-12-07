import type { PilarCronometrado, ResumoReuniao } from '../api/contrato';

export function pilaresEmOrdem(pilares: readonly PilarCronometrado[]): PilarCronometrado[] {
  return [...pilares].sort((a, b) => a.ordem - b.ordem || a.pilar_id - b.pilar_id);
}

export function pilarMaisDemorado(resumo: ResumoReuniao): string | undefined {
  if (typeof resumo.pilar_mais_demorado === 'string' && resumo.pilar_mais_demorado !== '') {
    return resumo.pilar_mais_demorado;
  }

  let maisDemorado: PilarCronometrado | undefined;
  for (const pilar of resumo.pilares) {
    if (maisDemorado === undefined || pilar.timer_segundos > maisDemorado.timer_segundos) {
      maisDemorado = pilar;
    }
  }

  return maisDemorado?.descricao;
}

export function presencaDoResumo(resumo: ResumoReuniao): { presentes: number; ausentes: number } {
  const presentesContados = resumo.participantes.filter((p) => p.presente).length;

  return {
    presentes: resumo.presentes ?? presentesContados,
    ausentes: resumo.ausentes ?? resumo.participantes.length - presentesContados,
  };
}
