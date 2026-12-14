#!/usr/bin/env bash
# 로컬 PostgreSQL 18 · Redis 를 이 프로젝트 것만 켜고 끈다. 데이터는 .data/ 에 둔다.
# 맥에 이미 도는 다른 PostgreSQL(5432)·Redis(6379)와 겹치지 않게 포트를 따로 쓴다.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA="$ROOT/.data"
PG_PORT=5433
REDIS_PORT=6380
PG_DATA="$DATA/postgres"
REDIS_DATA="$DATA/redis"
PG_BIN="$(brew --prefix postgresql@18 2>/dev/null)/bin"

require_tools() {
  if [ ! -x "$PG_BIN/postgres" ] || ! command -v redis-server >/dev/null; then
    echo "PostgreSQL 18 이나 Redis 가 없어요. 먼저 brew bundle 을 실행해 주세요." >&2
    exit 1
  fi
}

# 같은 포트에 다른 프로그램이 떠 있을 수 있으니, 포트가 아니라 데이터 폴더로 확인한다.
is_postgres_running() { "$PG_BIN/pg_ctl" -D "$PG_DATA" status >/dev/null 2>&1; }
is_redis_running() {
  [ "$(redis-cli -h 127.0.0.1 -p $REDIS_PORT config get dir 2>/dev/null | tail -1)" = "$REDIS_DATA" ]
}

start_postgres() {
  if [ ! -f "$PG_DATA/PG_VERSION" ]; then
    # 127.0.0.1 에서만 받는 개발용이라 비밀번호를 두지 않는다 (trust).
    "$PG_BIN/initdb" -D "$PG_DATA" -U brickbell --auth=trust --encoding=UTF8 --locale=C >/dev/null
  fi
  is_postgres_running && return
  "$PG_BIN/pg_ctl" -D "$PG_DATA" -l "$DATA/postgres.log" -w \
    -o "-p $PG_PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" start >/dev/null || {
    echo "PostgreSQL 을 켜지 못했어요. $DATA/postgres.log 를 봐 주세요." >&2
    exit 1
  }
}

ensure_database() {
  local query=("$PG_BIN/psql" -h 127.0.0.1 -p "$PG_PORT" -U brickbell -d postgres -Atc)
  [ "$("${query[@]}" "select 1 from pg_database where datname = 'brickbell'")" = 1 ] ||
    "${query[@]}" 'create database brickbell' >/dev/null
}

start_redis() {
  is_redis_running && return
  redis-server --port $REDIS_PORT --bind 127.0.0.1 --dir "$REDIS_DATA" \
    --daemonize yes --logfile "$DATA/redis.log" >/dev/null
  for _ in $(seq 50); do
    is_redis_running && return
    sleep 0.1
  done
  echo "Redis 를 켜지 못했어요. $DATA/redis.log 를 봐 주세요." >&2
  exit 1
}

start() {
  mkdir -p "$PG_DATA" "$REDIS_DATA"
  start_postgres
  ensure_database
  start_redis
  echo "PostgreSQL($PG_PORT) · Redis($REDIS_PORT) 를 켰어요."
}

stop() {
  if is_redis_running; then redis-cli -h 127.0.0.1 -p $REDIS_PORT shutdown save >/dev/null 2>&1 || true; fi
  if is_postgres_running; then "$PG_BIN/pg_ctl" -D "$PG_DATA" -m fast -w stop >/dev/null; fi
  echo "PostgreSQL · Redis 를 껐어요."
}

# 꺼져 있었으면 켜고 명령을 돌린 뒤 다시 끈다. 켜져 있었으면 그대로 둔다. (pnpm test)
run() {
  local was_running=false status=0
  if is_postgres_running && is_redis_running; then was_running=true; fi
  start
  "$@" || status=$?
  if [ "$was_running" = false ]; then stop; fi
  return $status
}

require_tools
case "${1:-}" in
  start) start ;;
  stop) stop ;;
  run) shift; run "$@" ;;
  *) echo "사용: services.sh start | stop | run <명령>" >&2; exit 1 ;;
esac
