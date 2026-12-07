import { Pool, type PoolClient, type PoolConfig } from 'pg';

type AoEnviarComando = () => void;

export class PoolQueContaComandos extends Pool {
  constructor(
    configuracao: PoolConfig,
    private readonly aoEnviarComando: AoEnviarComando,
  ) {
    super(configuracao);
  }

  override query(...argumentos: unknown[]): never {
    this.aoEnviarComando();
    return (super.query as (...repassados: unknown[]) => never)(...argumentos);
  }

  override connect(): Promise<PoolClient>;
  override connect(
    retorno: (
      erro: Error | undefined,
      cliente: PoolClient | undefined,
      liberar: () => void,
    ) => void,
  ): void;
  override connect(
    retorno?: (
      erro: Error | undefined,
      cliente: PoolClient | undefined,
      liberar: () => void,
    ) => void,
  ): Promise<PoolClient> | void {
    if (retorno) {
      return super.connect(retorno);
    }

    return super.connect().then((cliente) => this.contarComandosDe(cliente));
  }

  private contarComandosDe(cliente: PoolClient): PoolClient {
    const aoEnviarComando = this.aoEnviarComando;

    return new Proxy(cliente, {
      get(alvo, propriedade) {
        const valor: unknown = Reflect.get(alvo, propriedade, alvo);

        if (typeof valor !== 'function') {
          return valor;
        }

        if (propriedade === 'query') {
          return (...argumentos: unknown[]): unknown => {
            aoEnviarComando();
            return (valor as (...repassados: unknown[]) => unknown).apply(alvo, argumentos);
          };
        }

        return (valor as (...repassados: unknown[]) => unknown).bind(alvo);
      },
    });
  }
}
