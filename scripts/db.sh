#!/usr/bin/env bash
# Runs a Postgres cluster just for this project (port 5433, data in .pgdata).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@14/bin}"
DATA="$ROOT/.pgdata"
PORT=5433

case "${1:-}" in
  start)
    if [ ! -d "$DATA" ]; then
      "$PGBIN/initdb" -D "$DATA" --auth=trust --encoding=UTF8 --locale=C >/dev/null
    fi
    if ! "$PGBIN/pg_ctl" -D "$DATA" status >/dev/null; then
      # TCP on localhost only, no unix socket
      "$PGBIN/pg_ctl" -D "$DATA" -l "$DATA/server.log" -w \
        -o "-p $PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" start
    fi
    "$PGBIN/psql" -h 127.0.0.1 -p $PORT -d postgres -tAc \
      "SELECT 1 FROM pg_database WHERE datname='transcript_qa'" | grep -q 1 \
      || "$PGBIN/createdb" -h 127.0.0.1 -p $PORT transcript_qa
    ;;
  stop) "$PGBIN/pg_ctl" -D "$DATA" stop ;;
  psql) "$PGBIN/psql" -h 127.0.0.1 -p $PORT -d transcript_qa ;;
  *) echo "usage: scripts/db.sh start|stop|psql"; exit 1 ;;
esac
