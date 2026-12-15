#!/bin/sh
set -eu

export PGPASSWORD="$POSTGRES_PASSWORD"
export PGHOST="postgres"
export PGUSER="$POSTGRES_USER"

run_backup() {
  timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
  archive="/backups/tiurl-${timestamp}.dump"
  test_database="tiurl_restore_test"

  pg_dump --format=custom --no-owner --no-privileges --file="$archive" "$POSTGRES_DB"
  chmod 600 "$archive"
  pg_restore --list "$archive" >/dev/null

  psql --dbname=postgres --command="DROP DATABASE IF EXISTS ${test_database}"
  psql --dbname=postgres --command="CREATE DATABASE ${test_database}"
  pg_restore --no-owner --no-privileges --dbname="$test_database" "$archive"

  table_count="$(psql --dbname="$test_database" --tuples-only --no-align --command="SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'")"
  if [ "$table_count" -lt 5 ]; then
    echo "Restore verification failed: only ${table_count} public tables" >&2
    return 1
  fi

  psql --dbname=postgres --command="DROP DATABASE ${test_database}"
  find /backups -type f -name 'tiurl-*.dump' -mtime +14 -delete
  echo "Backup and restore verification completed: ${archive}"
}

while true; do
  run_backup
  sleep 86400
done
