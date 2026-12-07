import { carregarConfiguracao } from '@/config';
import { migrarBanco } from './migracao';

migrarBanco(carregarConfiguracao(process.env).urlDoBanco).catch((erro: unknown) => {
  console.error(erro);
  process.exitCode = 1;
});
