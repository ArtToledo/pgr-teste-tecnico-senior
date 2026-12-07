import { NivelHierarquico } from '@/modules/reunioes/domain';

export type TipoDeMovimento =
  | 'ESCALONAMENTO_DIRETO'
  | 'ESCALONAMENTO_ACELERADO'
  | 'ESCALONAMENTO_EMERGENCIAL'
  | 'REABERTURA_MESMO_NIVEL'
  | 'DEVOLUCAO_NIVEL_INFERIOR'
  | 'INDEFINIDO';

export function classificarMovimento(
  origem: string | null,
  destino: string | null,
): TipoDeMovimento {
  const nivelDeOrigem = NivelHierarquico.de(origem);
  const nivelDeDestino = NivelHierarquico.de(destino);

  if (!nivelDeOrigem || !nivelDeDestino) {
    return 'INDEFINIDO';
  }

  const salto = nivelDeDestino.ordem - nivelDeOrigem.ordem;

  if (salto === 0) {
    return 'REABERTURA_MESMO_NIVEL';
  }

  if (salto < 0) {
    return 'DEVOLUCAO_NIVEL_INFERIOR';
  }

  if (salto === 1) {
    return 'ESCALONAMENTO_DIRETO';
  }

  return salto === 2 ? 'ESCALONAMENTO_ACELERADO' : 'ESCALONAMENTO_EMERGENCIAL';
}
