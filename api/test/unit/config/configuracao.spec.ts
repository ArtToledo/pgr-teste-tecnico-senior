import { carregarConfiguracao } from '@/config';

describe('carregarConfiguracao', () => {
  it('monta a url do banco com os mesmos padroes do legado quando nada e informado', () => {
    const configuracao = carregarConfiguracao({});

    expect(configuracao.urlDoBanco).toBe(
      'postgresql://pgr_dev:pgr_dev_password@localhost:55432/pgr_teste',
    );
    expect(configuracao.porta).toBe(3000);
    expect(configuracao.maximoDeConexoes).toBe(10);
  });

  it('aceita as variaveis PGR_DB_* do legado', () => {
    const configuracao = carregarConfiguracao({
      PGR_DB_HOST: 'pgr-postgres',
      PGR_DB_PORT: '5432',
      PGR_DB_NAME: 'outro',
      PGR_DB_USER: 'usuario',
      PGR_DB_PASSWORD: 's3nh@:forte',
    });

    expect(configuracao.urlDoBanco).toBe(
      'postgresql://usuario:s3nh%40%3Aforte@pgr-postgres:5432/outro',
    );
  });

  it('trata variavel em branco como ausente, como o legado', () => {
    const configuracao = carregarConfiguracao({ PGR_DB_HOST: '   ', PGR_DB_PORT: '' });

    expect(configuracao.urlDoBanco).toContain('@localhost:55432/');
  });

  it('da precedencia a DATABASE_URL sobre as variaveis do legado', () => {
    const configuracao = carregarConfiguracao({
      DATABASE_URL: 'postgresql://a:b@banco:5432/c',
      PGR_DB_HOST: 'ignorado',
    });

    expect(configuracao.urlDoBanco).toBe('postgresql://a:b@banco:5432/c');
  });

  it('recusa porta fora do intervalo valido', () => {
    expect(() => carregarConfiguracao({ PGR_DB_PORT: '70000' })).toThrow(
      /Configuracao de ambiente invalida/,
    );
  });

  it('recusa DATABASE_URL que nao e do Postgres', () => {
    expect(() => carregarConfiguracao({ DATABASE_URL: 'mysql://a:b@c/d' })).toThrow(/DATABASE_URL/);
  });
});
