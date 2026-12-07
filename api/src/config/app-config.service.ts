import { type Configuracao } from './configuracao';

export class AppConfigService implements Configuracao {
  readonly nodeEnv: Configuracao['nodeEnv'];
  readonly porta: number;
  readonly urlDoBanco: string;
  readonly maximoDeConexoes: number;

  constructor(configuracao: Configuracao) {
    this.nodeEnv = configuracao.nodeEnv;
    this.porta = configuracao.porta;
    this.urlDoBanco = configuracao.urlDoBanco;
    this.maximoDeConexoes = configuracao.maximoDeConexoes;
  }
}
