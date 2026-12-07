import { NIVEIS, type Nivel, type Turno } from '../api/contrato';

export const DIAS_PADRAO = 10;
export const DIAS_MINIMO = 1;
export const DIAS_MAXIMO = 30;

const TURNO_POR_NOME: Record<string, Turno> = {
  A: 'A',
  MANHA: 'A',
  B: 'B',
  TARDE: 'B',
  C: 'C',
  NOITE: 'C',
};

export function lerInteiroPositivo(texto: string | null | undefined): number | undefined {
  if (texto === null || texto === undefined) return undefined;
  const limpo = texto.trim();
  if (!/^[0-9]+$/.test(limpo)) return undefined;

  const valor = Number(limpo);

  return Number.isSafeInteger(valor) && valor > 0 ? valor : undefined;
}

export function lerNivel(texto: string | null | undefined): Nivel | undefined {
  const limpo = texto?.trim().toUpperCase();

  return NIVEIS.find((nivel) => nivel === limpo);
}

export function lerTurno(texto: string | null | undefined): Turno | undefined {
  const limpo = texto?.trim().toUpperCase();

  return limpo === undefined ? undefined : TURNO_POR_NOME[limpo];
}

export function lerStatus(texto: string | null | undefined): string | undefined {
  const limpo = texto?.trim().toUpperCase();

  return limpo !== undefined && /^[A-Z0-9_]+$/.test(limpo) ? limpo : undefined;
}

export function lerSimNao(texto: string | null | undefined): boolean | undefined {
  const limpo = texto?.trim().toLowerCase();
  if (limpo === 'true') return true;
  if (limpo === 'false') return false;

  return undefined;
}

export function lerDias(texto: string | null | undefined): number {
  const valor = lerInteiroPositivo(texto);
  if (valor === undefined || valor < DIAS_MINIMO || valor > DIAS_MAXIMO) return DIAS_PADRAO;

  return valor;
}
