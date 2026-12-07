#!/bin/sh
set -eu

DIRETORIO=$(cd "$(dirname "$0")" && pwd)
SAIDA=${1:-"$DIRETORIO/../../docs/benchmark"}
PSQL="docker exec -i pgr-postgres psql -X -q -U pgr_dev -d pgr_teste -v ON_ERROR_STOP=1"

$PSQL -c "ANALYZE"

{
  echo "BEGIN;"
  echo "SELECT format('DROP INDEX %I', indexname) FROM pg_indexes WHERE schemaname = 'public' AND indexname NOT LIKE '%\_pkey' AND indexname NOT LIKE '%\_key' \\gexec"
  cat "$DIRETORIO/consultas.sql"
  echo "ROLLBACK;"
} | $PSQL > "$SAIDA/planos-sem-indices.txt"

$PSQL < "$DIRETORIO/consultas.sql" > "$SAIDA/planos-com-indices.txt"

echo "Planos gravados em $SAIDA"
