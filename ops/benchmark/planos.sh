#!/bin/sh
set -eu

DIRETORIO=$(cd "$(dirname "$0")" && pwd)
SAIDA=${1:-"$DIRETORIO/../../docs/benchmark"}
CONTAINER=${PGR_CONTAINER:-pgr-postgres}
PSQL="docker exec -i $CONTAINER psql -X -q -U pgr_dev -d pgr_teste -v ON_ERROR_STOP=1"

echo "Aviso: o passo sem indices faz DROP INDEX numa transacao e segura ACCESS EXCLUSIVE nas tabelas ate o ROLLBACK." >&2
echo "API e legado ligados a $CONTAINER ficam bloqueados enquanto isso; rode sem carga ou com PGR_CONTAINER apontando para uma copia do banco." >&2

$PSQL -c "ANALYZE"

{
  echo "BEGIN;"
  echo "SELECT format('DROP INDEX %I', indexname) FROM pg_indexes WHERE schemaname = 'public' AND indexname NOT LIKE '%\_pkey' AND indexname NOT LIKE '%\_key' \\gexec"
  cat "$DIRETORIO/consultas.sql"
  echo "ROLLBACK;"
} | $PSQL > "$SAIDA/planos-sem-indices.txt"

$PSQL < "$DIRETORIO/consultas.sql" > "$SAIDA/planos-com-indices.txt"

echo "Planos gravados em $SAIDA"
