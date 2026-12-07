import * as Joi from 'joi';

export interface Configuracao {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly porta: number;
  readonly urlDoBanco: string;
  readonly maximoDeConexoes: number;
}

interface VariaveisValidadas {
  NODE_ENV: Configuracao['nodeEnv'];
  PORT: number;
  DATABASE_URL?: string;
  PGR_DB_HOST: string;
  PGR_DB_PORT: number;
  PGR_DB_NAME: string;
  PGR_DB_USER: string;
  PGR_DB_PASSWORD: string;
  DATABASE_POOL_MAX: number;
}

const textoComPadrao = (padrao: string) => Joi.string().trim().empty('').default(padrao);

export const esquemaDasVariaveis = Joi.object<VariaveisValidadas>({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('production'),
  PORT: Joi.number().port().empty('').default(3000),
  DATABASE_URL: Joi.string()
    .trim()
    .empty('')
    .uri({ scheme: [/postgres(ql)?/] }),
  PGR_DB_HOST: textoComPadrao('localhost'),
  PGR_DB_PORT: Joi.number().port().empty('').default(55432),
  PGR_DB_NAME: textoComPadrao('pgr_teste'),
  PGR_DB_USER: textoComPadrao('pgr_dev'),
  PGR_DB_PASSWORD: textoComPadrao('pgr_dev_password'),
  DATABASE_POOL_MAX: Joi.number().integer().min(1).max(100).empty('').default(10),
}).unknown(true);

export function carregarConfiguracao(ambiente: NodeJS.ProcessEnv): Configuracao {
  const resultado = esquemaDasVariaveis.validate(ambiente, { abortEarly: false, convert: true });

  if (resultado.error) {
    throw new Error(`Configuracao de ambiente invalida: ${resultado.error.message}`);
  }

  const value: VariaveisValidadas = resultado.value;

  return {
    nodeEnv: value.NODE_ENV,
    porta: value.PORT,
    urlDoBanco: value.DATABASE_URL ?? montarUrlDoLegado(value),
    maximoDeConexoes: value.DATABASE_POOL_MAX,
  };
}

function montarUrlDoLegado(variaveis: VariaveisValidadas): string {
  const usuario = encodeURIComponent(variaveis.PGR_DB_USER);
  const senha = encodeURIComponent(variaveis.PGR_DB_PASSWORD);
  const banco = encodeURIComponent(variaveis.PGR_DB_NAME);

  return `postgresql://${usuario}:${senha}@${variaveis.PGR_DB_HOST}:${variaveis.PGR_DB_PORT}/${banco}`;
}
