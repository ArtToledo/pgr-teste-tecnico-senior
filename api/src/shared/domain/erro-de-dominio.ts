export type DetalhesDoErro = Readonly<Record<string, unknown>>;

export abstract class ErroDeDominio extends Error {
  abstract readonly httpStatus: number;

  constructor(
    mensagem: string,
    readonly detalhes: DetalhesDoErro = {},
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}

export abstract class ErroDeValidacao extends ErroDeDominio {
  readonly httpStatus = 400;
}

export abstract class ErroDeRecursoInexistente extends ErroDeDominio {
  readonly httpStatus = 404;
}
