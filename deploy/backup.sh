#!/usr/bin/env sh
# Backs up the database and the fabric photos into deploy/backups/, keeping the last 14 days.
# The large untouched originals are archived weekly (Sundays) only; the web-ready photos are archived every day.
# Run from the deploy folder, e.g. daily with cron:
#   15 3 * * * cd /opt/almostafa-shop/deploy && ./backup.sh >> backups/backup.log 2>&1
set -eu
cd "$(dirname "$0")"
mkdir -p backups
stamp=$(date +%Y-%m-%d_%H%M)

# Full SQL Server backup written inside the container, then copied out (a .bak restores with restore.sh).
docker compose exec -T db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -b -Q \
  "BACKUP DATABASE [almostafa] TO DISK = N'"'"'/tmp/almostafa.bak'"'"' WITH INIT, CHECKSUM"' >/dev/null
docker compose cp db:/tmp/almostafa.bak "backups/db_$stamp.bak"
docker compose exec -T -u 0 db rm -f /tmp/almostafa.bak
docker run --rm -v almostafa_uploads:/data:ro -v "$PWD/backups:/backup" alpine \
  tar czf "/backup/uploads_$stamp.tar.gz" -C /data .

if [ "$(date +%u)" = "7" ] || [ "${INCLUDE_ORIGINALS:-}" = "yes" ]; then
  docker run --rm -v almostafa_originals:/data:ro -v "$PWD/backups:/backup" alpine \
    tar czf "/backup/originals_$stamp.tar.gz" -C /data .
fi

find backups -name 'db_*.bak' -mtime +14 -delete
find backups -name 'uploads_*.tar.gz' -mtime +14 -delete
find backups -name 'originals_*.tar.gz' -mtime +29 -delete
echo "$(date -Iseconds) backup ok: db_$stamp.bak uploads_$stamp.tar.gz"
