#!/usr/bin/env sh
# Restores a backup made by backup.sh. THIS REPLACES the current shop data with the backup.
# Usage (from the deploy folder):  ./restore.sh backups/db_YYYY-MM-DD_HHMM.bak backups/uploads_YYYY-MM-DD_HHMM.tar.gz [backups/originals_….tar.gz]
set -eu
cd "$(dirname "$0")"
db_dump=${1:?Usage: ./restore.sh <db_….bak> <uploads_….tar.gz>}
uploads=${2:?Usage: ./restore.sh <db_….bak> <uploads_….tar.gz>}
originals=${3:-}
[ -f "$db_dump" ] && [ -f "$uploads" ] || { echo "Backup file not found."; exit 1; }

if [ "${CONFIRM:-}" != "yes" ]; then
  printf 'This replaces ALL current fabrics, orders and photos with the backup. Type RESTORE to continue: '
  read -r answer
  [ "$answer" = "RESTORE" ] || { echo "Cancelled."; exit 1; }
fi

docker compose up -d db
docker compose stop api web
until docker compose exec -T db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -b -Q "SELECT 1"' >/dev/null 2>&1; do sleep 1; done

docker compose cp "$db_dump" db:/tmp/restore.bak
docker compose exec -T -u 0 db chmod 644 /tmp/restore.bak
docker compose exec -T db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -b -Q \
  "IF DB_ID(N'"'"'almostafa'"'"') IS NOT NULL ALTER DATABASE [almostafa] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
   RESTORE DATABASE [almostafa] FROM DISK = N'"'"'/tmp/restore.bak'"'"' WITH REPLACE, CHECKSUM;
   ALTER DATABASE [almostafa] SET MULTI_USER;"'
docker compose exec -T -u 0 db rm -f /tmp/restore.bak
docker run --rm -v almostafa_uploads:/data -v "$(cd "$(dirname "$uploads")" && pwd):/backup:ro" alpine \
  sh -c "find /data -mindepth 1 -delete && tar xzf /backup/$(basename "$uploads") -C /data && chown -R 1654:1654 /data"
if [ -n "$originals" ]; then
  docker run --rm -v almostafa_originals:/data -v "$(cd "$(dirname "$originals")" && pwd):/backup:ro" alpine \
    sh -c "find /data -mindepth 1 -delete && tar xzf /backup/$(basename "$originals") -C /data && chown -R 1654:1654 /data"
fi

docker compose up -d
echo "Restore finished."
