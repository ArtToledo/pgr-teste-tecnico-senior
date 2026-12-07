import { type DetalhesDoErro, ErroDeValidacao } from '@/shared/domain';

export class ErroDeParametroInvalido extends ErroDeValidacao {
  constructor(mensagem: string, detalhes: DetalhesDoErro = {}) {
    super(mensagem, detalhes);
  }
}
