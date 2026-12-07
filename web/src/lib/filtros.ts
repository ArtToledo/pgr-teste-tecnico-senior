import { JANELAS_DE_SNAPSHOTS, OPCOES_DE_TOP3, lerOpcao } from './opcoes-de-filtro';

export function lerInteiroPositivo(texto: string | null | undefined): number | undefined {
  if (texto === null || texto === undefined) return undefined;
  const limpo = texto.trim();
  if (!/^[0-9]+$/.test(limpo)) return undefined;

  const valor = Number(limpo);

  return Number.isSafeInteger(valor) && valor > 0 ? valor : undefined;
}

export function lerSimNao(texto: string | null | undefined): boolean | undefined {
  const opcao = lerOpcao(texto, OPCOES_DE_TOP3);

  return opcao === undefined ? undefined : opcao === 'true';
}

export function lerJanela(texto: string | null | undefined): number | undefined {
  const valor = lerInteiroPositivo(texto);

  return valor !== undefined && JANELAS_DE_SNAPSHOTS.includes(valor) ? valor : undefined;
}
