const doisDigitos = (valor: number) => String(valor).padStart(2, '0');

export function formatarData(data: Date | null | undefined): string {
  if (!data) {
    return '';
  }

  return `${data.getUTCFullYear()}-${doisDigitos(data.getUTCMonth() + 1)}-${doisDigitos(data.getUTCDate())}`;
}

export function formatarDataHora(data: Date | null | undefined): string {
  if (!data) {
    return '';
  }

  const hora = [data.getUTCHours(), data.getUTCMinutes(), data.getUTCSeconds()]
    .map(doisDigitos)
    .join(':');

  return `${formatarData(data)} ${hora}`;
}
