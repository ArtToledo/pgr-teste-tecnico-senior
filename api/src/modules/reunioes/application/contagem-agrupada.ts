export type Contado<T> = T & { readonly quantidade: number };

export function somarQuantidades<T>(
  _grupos: readonly Contado<T>[],
  _criterio: (grupo: T) => boolean = () => true,
): number {
  throw new Error('nao implementado');
}
