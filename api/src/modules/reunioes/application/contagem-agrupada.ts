export type Contado<T> = T & { readonly quantidade: number };

export function somarQuantidades<T>(
  grupos: readonly Contado<T>[],
  criterio: (grupo: T) => boolean = () => true,
): number {
  return grupos.reduce((soma, grupo) => (criterio(grupo) ? soma + grupo.quantidade : soma), 0);
}
