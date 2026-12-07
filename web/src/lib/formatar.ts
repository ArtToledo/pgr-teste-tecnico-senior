const VAZIO = '—';

const numeroPorCasas = new Map<number, Intl.NumberFormat>();

function formatoNumerico(casas: number): Intl.NumberFormat {
  let formato = numeroPorCasas.get(casas);
  if (formato === undefined) {
    formato = new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    });
    numeroPorCasas.set(casas, formato);
  }

  return formato;
}

export function formatarNumero(valor: number, casas = 0): string {
  return formatoNumerico(casas).format(valor);
}

export function formatarValor(valor: number, unidade: string, casas = 2): string {
  const numero = formatarNumero(valor, casas);
  if (unidade === '') return numero;

  return unidade === '%' ? `${numero}%` : `${numero} ${unidade}`;
}

export function formatarData(texto: string): string {
  const encontrado = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  if (encontrado === null) return texto === '' ? VAZIO : texto;
  const [, ano, mes, dia] = encontrado;

  return `${dia}/${mes}/${ano}`;
}

export function formatarDataCurta(texto: string): string {
  const encontrado = /^\d{4}-(\d{2})-(\d{2})/.exec(texto);
  if (encontrado === null) return texto === '' ? VAZIO : texto;
  const [, mes, dia] = encontrado;

  return `${dia}/${mes}`;
}

export function formatarHora(texto: string): string {
  const encontrado = /[ T](\d{2}):(\d{2})/.exec(texto);
  if (encontrado === null) return VAZIO;
  const [, hora, minuto] = encontrado;

  return `${hora}:${minuto}`;
}

export function formatarDataHora(texto: string): string {
  if (texto === '') return VAZIO;
  const hora = formatarHora(texto);

  return hora === VAZIO ? formatarData(texto) : `${formatarData(texto)} ${hora}`;
}

export function formatarDuracao(totalSegundos: number): string {
  const segundos = Math.max(0, Math.round(totalSegundos));
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;

  if (horas > 0) return `${horas} h ${String(minutos).padStart(2, '0')} min`;
  if (minutos > 0) return `${minutos} min ${String(resto).padStart(2, '0')} s`;

  return `${resto} s`;
}

export function formatarCronometro(totalSegundos: number): string {
  const segundos = Math.max(0, Math.round(totalSegundos));
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = String(segundos % 60).padStart(2, '0');
  if (horas > 0) return `${horas}:${String(minutos).padStart(2, '0')}:${resto}`;
  return `${String(minutos).padStart(2, '0')}:${resto}`;
}

export function pluralizar(quantidade: number, singular: string, plural: string): string {
  return `${formatarNumero(quantidade)} ${quantidade === 1 ? singular : plural}`;
}

export function formatarMedicao(tempoMs: number, consultasSql: number): string {
  return `${formatarNumero(tempoMs)} ms · ${formatarNumero(consultasSql)} SQL`;
}

export function humanizar(codigo: string): string {
  const texto = codigo.trim().replace(/_/g, ' ').toLowerCase();
  if (texto === '') return VAZIO;

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function idInformado(id: number | null | undefined): id is number {
  return id !== null && id !== undefined && id > 0;
}

export function referenciaA(entidade: string, id: number, ausente: string): string {
  return idInformado(id) ? `${entidade} #${id}` : ausente;
}

export function textoOuVazio(texto: string | null | undefined): string {
  return texto === null || texto === undefined || texto.trim() === '' ? VAZIO : texto;
}
