import { ErroDeParametroInvalido } from './erro-de-parametro-invalido';

export type ErroDoParametro = (valorRecebido: string) => ErroDeParametroInvalido;

const SO_DIGITOS = /^[0-9]+$/;
const INTEIRO_COM_SINAL = /^[+-]?[0-9]+$/;

export function lerTextoInformado(valor: unknown): string | undefined {
  const texto = Array.isArray(valor) ? valor.filter(ehTexto).join(',') : valor;

  if (!ehTexto(texto)) {
    return undefined;
  }

  return texto.trim() === '' ? undefined : texto;
}

export function lerIdentificadorOpcional(
  valor: unknown,
  erroDoParametro: ErroDoParametro,
): number | undefined {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    return undefined;
  }

  return converterIdentificador(texto, erroDoParametro);
}

export function lerIdentificador(valor: unknown, erroDoParametro: ErroDoParametro): number {
  const texto = lerTextoInformado(valor);

  if (texto === undefined) {
    throw erroDoParametro('');
  }

  return converterIdentificador(texto, erroDoParametro);
}

export function lerInteiroTolerante(valor: unknown): number | undefined {
  const texto = lerTextoInformado(valor)?.trim();

  if (texto === undefined || !INTEIRO_COM_SINAL.test(texto)) {
    return undefined;
  }

  const numero = Number(texto);

  return Number.isSafeInteger(numero) ? numero : undefined;
}

function converterIdentificador(texto: string, erroDoParametro: ErroDoParametro): number {
  const limpo = texto.trim();
  const numero = Number(limpo);

  if (!SO_DIGITOS.test(limpo) || !Number.isSafeInteger(numero)) {
    throw erroDoParametro(texto);
  }

  return numero;
}

function ehTexto(valor: unknown): valor is string {
  return typeof valor === 'string';
}
