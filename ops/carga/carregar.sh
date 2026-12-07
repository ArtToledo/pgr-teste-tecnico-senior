#!/bin/sh
set -eu

TABELAS="planta pessoa pilar indicador reuniao reuniao_usuario reuniao_pilar indicador_valor meta_indicador dashboard_snapshot plano_acao piap escalonamento comentario"

linhas=0
for tabela in $TABELAS; do
  existe=$(psql -tAc "SELECT count(*) FROM (SELECT 1 FROM $tabela LIMIT 1) AS t")
  linhas=$((linhas + existe))
done

if [ "$linhas" -gt 0 ]; then
  echo "Carga ignorada: o banco ja tem dados"
  exit 0
fi

{
  echo "BEGIN;"
  for tabela in $TABELAS; do
    colunas=$(head -n 1 "/dados/$tabela.csv" | tr -d '\r')
    echo "\\copy $tabela($colunas) FROM '/dados/$tabela.csv' WITH (FORMAT csv, HEADER true, NULL '')"
  done
  echo "COMMIT;"
} | psql -v ON_ERROR_STOP=1 -q

for tabela in $TABELAS; do
  echo "$tabela: $(psql -tAc "SELECT count(*) FROM $tabela") linhas"
done
